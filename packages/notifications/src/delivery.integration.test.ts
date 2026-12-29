import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { db } from '@luminol/database';
import {
  claimDueEmailDeliveries,
  createNotificationEvent,
  deliverEmail,
} from './server';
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

  it('cancels a queued retry after withdrawal and does not send to a deleted learner', async () => {
    const learnerId = `${fixtureId}-consent`;
    await db.user.create({
      data: {
        id: learnerId,
        clerkId: learnerId,
        email: `${learnerId}@example.test`,
      },
    });
    try {
      const preference = await db.notificationPreference.create({
        data: {
          userId: learnerId,
          channel: 'EMAIL',
          category: 'MARKETING',
          enabled: true,
          consentedAt: new Date(),
        },
      });
      const queued = await createNotificationEvent({
        idempotencyKey: `${learnerId}-marketing`,
        recipientId: learnerId,
        templateKey: 'account_notice',
        category: 'marketing',
        payload: {
          subject: 'Synthetic marketing',
          message: 'Synthetic message',
        },
        channels: ['email'],
      });
      expect(queued.notifications).toHaveLength(1);
      const id = queued.notifications[0]!.id;
      const lease = `${learnerId}-retry`;
      await db.notification.update({
        where: { id },
        data: {
          status: 'PROCESSING',
          lockToken: lease,
          lockedUntil: futureDue,
          attemptCount: 1,
        },
      });
      await db.notificationPreference.update({
        where: { id: preference.id },
        data: { enabled: false, consentedAt: null },
      });
      const provider: EmailProvider = {
        send: vi
          .fn()
          .mockResolvedValue({ providerReference: `${learnerId}-sent` }),
      };
      await expect(deliverEmail(id, provider, lease)).resolves.toMatchObject({
        status: 'CANCELLED',
        attemptCount: 1,
        lockToken: null,
        lockedUntil: null,
        lastErrorCode: 'MARKETING_CONSENT_MISSING',
      });
      expect(provider.send).not.toHaveBeenCalled();
      expect(
        await db.notificationDeliveryAttempt.count({
          where: { notificationId: id },
        }),
      ).toBe(0);
      await db.notificationPreference.update({
        where: { id: preference.id },
        data: { enabled: true, consentedAt: new Date() },
      });
      await deliverEmail(id, provider, lease);
      expect(provider.send).not.toHaveBeenCalled();

      const transactional = await createNotificationEvent({
        idempotencyKey: `${learnerId}-transactional`,
        recipientId: learnerId,
        templateKey: 'account_notice',
        category: 'transactional',
        payload: {
          subject: 'Synthetic account notice',
          message: 'Synthetic message',
        },
        channels: ['email'],
      });
      const transactionalId = transactional.notifications[0]!.id;
      await db.user.update({
        where: { id: learnerId },
        data: { deletedAt: new Date() },
      });
      await expect(
        deliverEmail(transactionalId, provider),
      ).resolves.toMatchObject({
        status: 'CANCELLED',
        attemptCount: 0,
        lockToken: null,
        lockedUntil: null,
        lastErrorCode: 'RECIPIENT_DELETED',
      });
      expect(provider.send).not.toHaveBeenCalled();
    } finally {
      await db.notificationEvent.deleteMany({
        where: { recipientId: learnerId },
      });
      await db.user.deleteMany({ where: { id: learnerId } });
    }
  });

  it.each(['Etc/GMT-2', 'Etc/GMT+2'])(
    'uses UTC eligibility and lease timestamps in session timezone %s',
    async (timeZone) => {
      await db.$transaction(async (tx) => {
        // Transaction-local settings and a temporary copy isolate the global claim
        // from every other notification and database connection in the test suite.
        await tx.$queryRaw`SELECT set_config('TimeZone', ${timeZone}, true)`;
        await tx.$executeRaw`
          CREATE TEMP TABLE "Notification" (LIKE public."Notification" INCLUDING ALL) ON COMMIT DROP
        `;
        const settings = await tx.$queryRaw<
          { timezone: string; tempTable: boolean }[]
        >`
          SELECT current_setting('TimeZone') AS timezone,
                 to_regclass('"Notification"') = to_regclass('pg_temp."Notification"') AS "tempTable"
        `;
        expect(settings[0]).toEqual({ timezone: timeZone, tempTable: true });
        await tx.$executeRaw`
          WITH clock AS (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS utc)
          INSERT INTO "Notification" (
            "id", "eventId", "recipientId", "channel", "status", "title", "preview", "body",
            "scheduledAt", "updatedAt", "lockToken", "lockedUntil"
          )
          SELECT f.id, f.id || '-event', 'synthetic-user', f.channel::"NotificationChannel",
                 f.status::"NotificationStatus", 'Fixture', 'Fixture', 'Fixture',
                 clock.utc + f.schedule_offset, clock.utc, f.token, clock.utc + f.lease_offset
          FROM clock CROSS JOIN (VALUES
            ('due-pending', 'EMAIL', 'PENDING', INTERVAL '-5 minutes', NULL::text, NULL::interval),
            ('future-pending', 'EMAIL', 'PENDING', INTERVAL '5 minutes', NULL, NULL),
            ('due-retry', 'EMAIL', 'RETRY_SCHEDULED', INTERVAL '-5 minutes', NULL, NULL),
            ('future-retry', 'EMAIL', 'RETRY_SCHEDULED', INTERVAL '5 minutes', NULL, NULL),
            ('active', 'EMAIL', 'PROCESSING', INTERVAL '-5 minutes', 'active-lease', INTERVAL '5 minutes'),
            ('expired', 'EMAIL', 'PROCESSING', INTERVAL '-5 minutes', 'expired-lease', INTERVAL '-5 minutes'),
            ('in-app', 'IN_APP', 'PENDING', INTERVAL '-5 minutes', NULL, NULL)
          ) AS f(id, channel, status, schedule_offset, token, lease_offset)
        `;

        const claims = await claimDueEmailDeliveries(10, tx);
        expect(claims.map(({ id }) => id).sort()).toEqual([
          'due-pending',
          'due-retry',
          'expired',
        ]);
        expect(new Set(claims.map(({ lockToken }) => lockToken)).size).toBe(3);
        expect(claims.find(({ id }) => id === 'expired')?.lockToken).not.toBe(
          'expired-lease',
        );
        const claimed = await tx.$queryRaw<
          {
            id: string;
            lockToken: string;
            leaseSeconds: number;
            updateAgeSeconds: number;
          }[]
        >`
          SELECT "id", "lockToken",
            EXTRACT(EPOCH FROM ("lockedUntil" - "updatedAt"))::int AS "leaseSeconds",
            ABS(EXTRACT(EPOCH FROM ("updatedAt" - (statement_timestamp() AT TIME ZONE 'UTC'))))::float8 AS "updateAgeSeconds"
          FROM "Notification" WHERE "id" IN ('due-pending', 'due-retry', 'expired')
        `;
        expect(claimed).toHaveLength(3);
        for (const row of claimed) {
          expect(row.lockToken).toBe(
            claims.find(({ id }) => id === row.id)?.lockToken,
          );
          expect(row.leaseSeconds).toBe(300);
          expect(row.updateAgeSeconds).toBeLessThan(5);
        }
        const untouched = await tx.$queryRaw<
          { id: string; status: string; lockToken: string | null }[]
        >`
          SELECT "id", "status"::text, "lockToken" FROM "Notification"
          WHERE "id" IN ('future-pending', 'future-retry', 'active', 'in-app') ORDER BY "id"
        `;
        expect(untouched).toEqual([
          { id: 'active', status: 'PROCESSING', lockToken: 'active-lease' },
          { id: 'future-pending', status: 'PENDING', lockToken: null },
          { id: 'future-retry', status: 'RETRY_SCHEDULED', lockToken: null },
          { id: 'in-app', status: 'PENDING', lockToken: null },
        ]);
        expect(await claimDueEmailDeliveries(10, tx)).toEqual([]);
      });
    },
  );
});
