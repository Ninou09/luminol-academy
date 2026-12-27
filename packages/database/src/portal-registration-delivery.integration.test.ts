import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { db } from './index';
import {
  dispatchPortalRegistrationBatch,
  retryPortalRegistrationDeletions,
  type RegistrationTransport,
} from './portal-registration-delivery';
import { portalRegistrationEventId } from './portal-registration';

const suite = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const ids: string[] = [];
const config = {
  endpoint: 'https://crm.example.com/api/integrations/portal/registrations',
  token: 'r'.repeat(64),
};
const timestamp = new Date();
const later = (ms: number) => new Date(timestamp.getTime() + ms);
const learner = () => {
  const id = 'c' + randomBytes(12).toString('hex');
  ids.push(id);
  return id;
};
const identifier = (id: string, deletion: boolean) =>
  portalRegistrationEventId(
    id,
    deletion ? 'VERIFIED_STUDENT_DELETED' : 'VERIFIED_STUDENT_REGISTERED',
  );
async function enqueue(id: string, deletion = false) {
  const event = deletion
    ? 'VERIFIED_STUDENT_DELETED'
    : 'VERIFIED_STUDENT_REGISTERED';
  return db.portalRegistrationOutbox.create({
    data: {
      id: identifier(id, deletion),
      learnerId: id,
      event,
      verifiedAt: timestamp,
      nextAttemptAt: timestamp,
    },
  });
}
function transport() {
  return vi
    .fn<RegistrationTransport>()
    .mockImplementation(async (_config, event) => ({
      status: 200,
      body: JSON.stringify({
        contract_version: 1,
        learner_id: event.learner_id,
        external_id: event.external_id,
        status: event.event === 'VERIFIED_STUDENT_DELETED' ? 'DELETED' : 'NEW',
        replayed: false,
      }),
    }));
}
function row(id: string, deletion = false) {
  return db.portalRegistrationOutbox.findUniqueOrThrow({
    where: { id: identifier(id, deletion) },
  });
}

suite('durable registration delivery', () => {
  afterAll(async () => {
    await db.portalRegistrationOutbox.deleteMany({
      where: { learnerId: { in: ids } },
    });
    await db.$disconnect();
  });

  it('disabled mode does not dispatch, and lease elects one concurrent sender', async () => {
    const id = learner();
    await enqueue(id);
    const send = transport();
    expect(
      (
        await dispatchPortalRegistrationBatch(db, null, {
          transport: send,
          now: timestamp,
        })
      ).disabled,
    ).toBe(true);
    expect(send).not.toHaveBeenCalled();
    const results = await Promise.all([
      dispatchPortalRegistrationBatch(db, config, {
        transport: send,
        now: timestamp,
      }),
      dispatchPortalRegistrationBatch(db, config, {
        transport: send,
        now: timestamp,
      }),
    ]);
    expect(results.reduce((sum, r) => sum + r.delivered, 0)).toBe(1);
    expect(send).toHaveBeenCalledOnce();
    expect(await row(id)).toMatchObject({
      deliveryStatus: 'DELIVERED',
      attempts: 1,
      receiptStatus: 'NEW',
      lockToken: null,
      lockedUntil: null,
    });
  });

  it('prioritizes deletion and suppresses only unacknowledged registration', async () => {
    const pending = learner();
    await enqueue(pending);
    await enqueue(pending, true);
    const send = transport();
    const result = await dispatchPortalRegistrationBatch(db, config, {
      transport: send,
      now: timestamp,
    });
    expect(result).toMatchObject({ delivered: 1, superseded: 1 });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[1].event).toBe('VERIFIED_STUDENT_DELETED');
    expect(await row(pending)).toMatchObject({
      deliveryStatus: 'SUPERSEDED',
      receiptStatus: null,
    });
    expect(await row(pending, true)).toMatchObject({
      deliveryStatus: 'DELIVERED',
      receiptStatus: 'DELETED',
    });

    const acknowledged = learner();
    await enqueue(acknowledged);
    await dispatchPortalRegistrationBatch(db, config, {
      transport: send,
      now: timestamp,
    });
    await enqueue(acknowledged, true);
    await dispatchPortalRegistrationBatch(db, config, {
      transport: send,
      now: timestamp,
    });
    expect(await row(acknowledged)).toMatchObject({
      deliveryStatus: 'DELIVERED',
      receiptStatus: 'NEW',
    });
    expect(await row(acknowledged, true)).toMatchObject({
      deliveryStatus: 'DELIVERED',
      receiptStatus: 'DELETED',
    });
  });

  it('lost response retries the same immutable event; stale worker cannot save receipt', async () => {
    const id = learner();
    await enqueue(id);
    const send = transport();
    send.mockRejectedValueOnce(new Error('response lost'));
    expect(
      (
        await dispatchPortalRegistrationBatch(db, config, {
          transport: send,
          now: timestamp,
        })
      ).retrying,
    ).toBe(1);
    expect(await row(id)).toMatchObject({
      deliveryStatus: 'PENDING',
      attempts: 1,
      nextAttemptAt: later(60_000),
    });
    expect(
      (
        await dispatchPortalRegistrationBatch(db, config, {
          transport: send,
          now: later(30_000),
        })
      ).processed,
    ).toBe(0);
    expect(
      (
        await dispatchPortalRegistrationBatch(db, config, {
          transport: send,
          now: later(60_001),
        })
      ).delivered,
    ).toBe(1);
    expect(send.mock.calls[0]?.[1]).toEqual(send.mock.calls[1]?.[1]);

    const stale = learner();
    await enqueue(stale);
    let release!: () => void;
    let entered!: () => void;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const delayed: RegistrationTransport = async (cfg, event) => {
      entered();
      await wait;
      return send(cfg, event);
    };
    const first = dispatchPortalRegistrationBatch(db, config, {
      transport: delayed,
      now: timestamp,
    });
    await started;
    await dispatchPortalRegistrationBatch(db, config, {
      transport: send,
      now: later(60_001),
    });
    release();
    expect((await first).delivered).toBe(0);
    expect(await row(stale)).toMatchObject({
      deliveryStatus: 'DELIVERED',
      attempts: 2,
      receiptStatus: 'NEW',
    });
  });

  it('terminal deletion failures stay visible for operator recovery and retries exhaust safely', async () => {
    const a = learner();
    await enqueue(a);
    await enqueue(a, true);
    const send = transport().mockResolvedValueOnce({
      status: 403,
      body: 'private',
    });
    const result = await dispatchPortalRegistrationBatch(db, config, {
      transport: send,
      now: timestamp,
    });
    expect(result).toMatchObject({ needsReview: 1, superseded: 1 });
    expect(await row(a, true)).toMatchObject({
      deliveryStatus: 'NEEDS_REVIEW',
      errorCode: 'AUTHORIZATION_FAILED',
      lockToken: null,
    });
    expect(await row(a)).toMatchObject({
      deliveryStatus: 'SUPERSEDED',
      receiptStatus: null,
    });
    const b = learner();
    await enqueue(b, true);
    await db.portalRegistrationOutbox.update({
      where: { id: identifier(b, true) },
      data: { attempts: 7 },
    });
    send.mockResolvedValueOnce({ status: 503, body: 'receiver offline' });
    expect(
      (
        await dispatchPortalRegistrationBatch(db, config, {
          transport: send,
          now: timestamp,
        })
      ).needsReview,
    ).toBe(1);
    expect(await row(b, true)).toMatchObject({
      deliveryStatus: 'NEEDS_REVIEW',
      attempts: 8,
      receiptStatus: null,
    });
    expect(
      (
        await dispatchPortalRegistrationBatch(db, config, {
          transport: send,
          now: later(9e6),
        })
      ).processed,
    ).toBe(0);
    const aBefore = await row(a, true);
    expect(
      await retryPortalRegistrationDeletions(db, null, later(9e6)),
    ).toEqual({ reset: 0, disabled: true });
    expect(
      await retryPortalRegistrationDeletions(db, config, later(9e6)),
    ).toEqual({ reset: 2, disabled: false });
    expect(await row(a, true)).toMatchObject({
      id: aBefore.id,
      learnerId: aBefore.learnerId,
      verifiedAt: aBefore.verifiedAt,
      event: aBefore.event,
      deliveryStatus: 'PENDING',
      attempts: 0,
      receiptStatus: null,
    });
    expect(
      (
        await dispatchPortalRegistrationBatch(db, config, {
          transport: send,
          now: later(9e6),
        })
      ).delivered,
    ).toBe(2);
    expect(await row(a, true)).toMatchObject({
      deliveryStatus: 'DELIVERED',
      receiptStatus: 'DELETED',
    });
  });
});
