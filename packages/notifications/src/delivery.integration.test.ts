import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { db } from '@luminol/database';
import { claimDueEmailDeliveries, deliverEmail } from './server';
import type { EmailProvider } from './index';

// Claims are global, so only run against the explicitly configured test database.
const suite =
  process.env.TEST_DATABASE_URL &&
  process.env.TEST_DATABASE_URL === process.env.DATABASE_URL
    ? describe
    : describe.skip;
const fixtureId = `notification-lease-${randomUUID()}`;
const oldDue = new Date('2000-01-01T00:00:00.000Z');
const futureDue = new Date('2100-01-01T00:00:00.000Z');

async function enqueue(
  name: string,
  options: {
    lease?: { token: string; expiresAt: Date };
    channel?: 'EMAIL' | 'IN_APP';
    future?: boolean;
  } = {},
) {
  const event = await db.notificationEvent.create({
    data: {
      id: `${fixtureId}-${name}-event`,
      idempotencyKey: `${fixtureId}-${name}`,
      recipientId: fixtureId,
      templateKey: 'account_notice',
      category: 'TRANSACTIONAL',
      payload: {},
    },
  });
  return db.notification.create({
    data: {
      id: `${fixtureId}-${name}`,
      eventId: event.id,
      recipientId: fixtureId,
      channel: options.channel ?? 'EMAIL',
      title: 'Synthetic account notice',
      preview: 'Synthetic account notice',
      body: name,
      scheduledAt: options.future ? futureDue : oldDue,
      ...(options.lease
        ? {
            status: 'PROCESSING',
            lockToken: options.lease.token,
            lockedUntil: options.lease.expiresAt,
          }
        : {}),
    },
  });
}

suite('notification worker batch leases', () => {
  beforeAll(async () => {
    await db.user.create({
      data: {
        id: fixtureId,
        clerkId: `clerk-${fixtureId}`,
        email: `${fixtureId}@example.test`,
      },
    });
  });

  afterAll(async () => {
    await db.notificationEvent.deleteMany({
      where: { recipientId: fixtureId },
    });
    await db.user.deleteMany({ where: { id: fixtureId } });
    await db.$disconnect();
  });

  it('claims two due deliveries with distinct leases, recovers an expired lease, and preserves retries', async () => {
    const expiredToken = `expired-${fixtureId}`;
    const pending = await enqueue('pending');
    const recovered = await enqueue('recovered', {
      lease: { token: expiredToken, expiresAt: oldDue },
    });
    const activeToken = `active-${fixtureId}`;
    const active = await enqueue('active', {
      lease: {
        token: activeToken,
        expiresAt: futureDue,
      },
    });
    const future = await enqueue('future', { future: true });
    const inApp = await enqueue('in-app', { channel: 'IN_APP' });

    const claims = await claimDueEmailDeliveries(2);
    expect(claims.map(({ id }) => id).sort()).toEqual(
      [pending.id, recovered.id].sort(),
    );
    expect(new Set(claims.map(({ lockToken }) => lockToken)).size).toBe(2);
    const pendingLease = claims.find(({ id }) => id === pending.id)!;
    const recoveredLease = claims.find(({ id }) => id === recovered.id)!;
    expect(recoveredLease.lockToken).not.toBe(expiredToken);
    const persistedLeases = await db.notification.findMany({
      where: { id: { in: [pending.id, recovered.id] } },
      select: { id: true, status: true, lockToken: true },
    });
    expect(persistedLeases).toEqual(
      expect.arrayContaining(
        claims.map((claim) => ({ ...claim, status: 'PROCESSING' })),
      ),
    );

    const provider: EmailProvider = {
      send: vi
        .fn<EmailProvider['send']>()
        .mockResolvedValueOnce({ providerReference: `sent-${fixtureId}` })
        .mockRejectedValueOnce(new Error('Synthetic provider failure')),
    };
    await deliverEmail(recovered.id, provider, expiredToken);
    await deliverEmail(pending.id, provider, recoveredLease.lockToken);
    expect(provider.send).not.toHaveBeenCalled();

    await expect(
      deliverEmail(pending.id, provider, pendingLease.lockToken),
    ).resolves.toMatchObject({
      id: pending.id,
      status: 'DELIVERED',
      attemptCount: 1,
      lockToken: null,
      lockedUntil: null,
    });
    await expect(
      deliverEmail(recovered.id, provider, recoveredLease.lockToken),
    ).resolves.toMatchObject({
      id: recovered.id,
      status: 'RETRY_SCHEDULED',
      attemptCount: 1,
      lockToken: null,
      lockedUntil: null,
    });
    expect(provider.send).toHaveBeenCalledTimes(2);
    expect(provider.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: `${fixtureId}@example.test`,
        idempotencyKey: `${pending.eventId}:email`,
      }),
    );
    expect(provider.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: `${fixtureId}@example.test`,
        idempotencyKey: `${recovered.eventId}:email`,
      }),
    );
    const attempts = await db.notificationDeliveryAttempt.findMany({
      where: { notificationId: { in: [pending.id, recovered.id] } },
      select: { notificationId: true, attemptNumber: true, status: true },
    });
    expect(attempts).toHaveLength(2);
    expect(attempts).toEqual(
      expect.arrayContaining([
        { notificationId: pending.id, attemptNumber: 1, status: 'SUCCEEDED' },
        { notificationId: recovered.id, attemptNumber: 1, status: 'FAILED' },
      ]),
    );
    const untouched = await db.notification.findMany({
      where: { id: { in: [future.id, inApp.id, active.id] } },
      select: { id: true, status: true, lockToken: true },
    });
    expect(untouched).toHaveLength(3);
    expect(untouched).toEqual(
      expect.arrayContaining([
        { id: future.id, status: 'PENDING', lockToken: null },
        { id: inApp.id, status: 'PENDING', lockToken: null },
        { id: active.id, status: 'PROCESSING', lockToken: activeToken },
      ]),
    );
  });
});
