import 'server-only';
import { randomUUID } from 'node:crypto';
import { db, type Prisma } from '@luminol/database';
import {
  notificationEventSchema,
  retryDelayMs,
  shouldDeliver,
  type EmailProvider,
} from './index';

type VerifiedOrganization = { id: string };
type VerifiedMembership = { id: string };

async function loadActiveVerifiedOrganization(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<VerifiedOrganization> {
  const rows = await tx.$queryRaw<VerifiedOrganization[]>`
    SELECT "id"
    FROM "Organization"
    WHERE "id" = ${organizationId}
      AND "status" = 'ACTIVE'
      AND "archivedAt" IS NULL
    FOR SHARE
  `;
  const organization = rows[0];
  if (!organization) throw new Error('Active verified organization not found');
  return organization;
}

async function requireActiveOrganizationRecipient(
  tx: Prisma.TransactionClient,
  organizationId: string,
  recipientId: string,
) {
  const rows = await tx.$queryRaw<VerifiedMembership[]>`
    SELECT membership."id"
    FROM "OrganizationMembership" AS membership
    INNER JOIN "User" AS recipient
      ON recipient."id" = membership."userId"
    WHERE membership."organizationId" = ${organizationId}
      AND membership."userId" = ${recipientId}
      AND membership."active" = TRUE
      AND membership."endedAt" IS NULL
      AND recipient."deletedAt" IS NULL
    FOR SHARE OF membership, recipient
  `;
  if (!rows[0])
    throw new Error('Active organization recipient membership not found');
}

export async function createNotificationEvent(input: unknown) {
  const parsed = notificationEventSchema.parse(input);
  return db.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.notificationEvent.findUnique({
      where: { idempotencyKey: parsed.idempotencyKey },
      include: { notifications: true },
    });
    if (existing) return existing;

    const organization = parsed.organizationId
      ? await loadActiveVerifiedOrganization(tx, parsed.organizationId)
      : null;
    if (organization)
      await requireActiveOrganizationRecipient(
        tx,
        organization.id,
        parsed.recipientId,
      );

    const preference = await tx.notificationPreference.findMany({
      where: {
        userId: parsed.recipientId,
        category: parsed.category.toUpperCase() as
          'TRANSACTIONAL' | 'MARKETING',
        ...(organization
          ? {
              OR: [
                { organizationId: organization.id },
                { organizationId: null },
              ],
            }
          : { organizationId: null }),
      },
    });
    const channels = parsed.channels.filter((channel) => {
      const dbChannel = channel.toUpperCase() as 'IN_APP' | 'EMAIL';
      const scopedPreference = organization
        ? preference.find(
            (item) =>
              item.channel === dbChannel &&
              item.organizationId === organization.id,
          )
        : undefined;
      const globalPreference = preference.find(
        (item) => item.channel === dbChannel && item.organizationId === null,
      );
      return shouldDeliver(
        parsed.category,
        (scopedPreference ?? globalPreference)?.enabled ??
          parsed.category === 'transactional',
      );
    });
    return tx.notificationEvent.create({
      data: {
        idempotencyKey: parsed.idempotencyKey,
        recipient: { connect: { id: parsed.recipientId } },
        ...(organization
          ? {
              organizationId: organization.id,
              organizationRecord: { connect: { id: organization.id } },
            }
          : {}),
        templateKey: parsed.templateKey,
        category: parsed.category.toUpperCase() as
          'TRANSACTIONAL' | 'MARKETING',
        payload: parsed.payload,
        notifications: {
          create: channels.map((channel) => ({
            recipient: { connect: { id: parsed.recipientId } },
            ...(organization
              ? {
                  organizationId: organization.id,
                  organizationRecord: { connect: { id: organization.id } },
                }
              : {}),
            channel: channel.toUpperCase() as 'IN_APP' | 'EMAIL',
            title: parsed.payload.subject,
            preview: parsed.payload.message.slice(0, 140),
            body: parsed.payload.message,
          })),
        },
      },
      include: { notifications: true },
    });
  });
}

export async function deliverEmail(
  notificationId: string,
  provider: EmailProvider,
  existingLockToken?: string,
) {
  const initial = await db.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, channel: true, status: true, lockToken: true },
  });
  if (!initial || initial.channel !== 'EMAIL')
    throw new Error('Email notification not found');
  if (
    initial.status === 'DELIVERED' ||
    initial.status === 'DEAD_LETTER' ||
    initial.status === 'CANCELLED'
  )
    return initial;
  const lockToken = existingLockToken ?? randomUUID();
  if (!existingLockToken) {
    const claimed = await db.notification.updateMany({
      where: {
        id: initial.id,
        status: { in: ['PENDING', 'RETRY_SCHEDULED'] },
        scheduledAt: { lte: new Date() },
      },
      data: {
        status: 'PROCESSING',
        lockToken,
        lockedUntil: new Date(Date.now() + 5 * 60_000),
      },
    });
    if (claimed.count !== 1)
      return db.notification.findUniqueOrThrow({ where: { id: initial.id } });
  } else if (
    initial.status !== 'PROCESSING' ||
    initial.lockToken !== lockToken
  ) {
    return initial;
  }
  // Queue-time consent is not permanent permission. Re-read the lease and
  // recipient preferences immediately before contacting the provider.
  const item = await db.notification.findUnique({
    where: { id: notificationId },
    include: {
      event: { select: { category: true } },
      recipient: {
        select: {
          email: true,
          deletedAt: true,
          notificationPreferences: {
            where: { channel: 'EMAIL', category: 'MARKETING' },
            select: { organizationId: true, enabled: true, consentedAt: true },
          },
        },
      },
    },
  });
  if (
    !item ||
    item.status !== 'PROCESSING' ||
    item.lockToken !== lockToken ||
    !item.lockedUntil ||
    item.lockedUntil <= new Date()
  )
    return item;

  const preferences = item.recipient.notificationPreferences;
  const scoped = item.organizationId
    ? preferences.find(
        (preference) => preference.organizationId === item.organizationId,
      )
    : undefined;
  const global = preferences.find(
    (preference) => preference.organizationId === null,
  );
  const effective = scoped ?? global;
  const blocked = item.recipient.deletedAt
    ? 'RECIPIENT_DELETED'
    : item.event.category === 'MARKETING' &&
        (!effective?.enabled || !effective.consentedAt)
      ? 'MARKETING_CONSENT_MISSING'
      : null;
  if (blocked) {
    await db.notification.updateMany({
      where: { id: item.id, status: 'PROCESSING', lockToken },
      data: {
        status: 'CANCELLED',
        lastErrorCode: blocked,
        lockToken: null,
        lockedUntil: null,
      },
    });
    return db.notification.findUniqueOrThrow({ where: { id: item.id } });
  }
  const attempt = item.attemptCount + 1;
  try {
    const result = await provider.send({
      to: item.recipient.email,
      subject: item.title,
      text: item.body,
      idempotencyKey: `${item.eventId}:email`,
    });
    return db.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.notificationDeliveryAttempt.create({
        data: {
          notificationId: item.id,
          attemptNumber: attempt,
          status: 'SUCCEEDED',
          providerReference: result.providerReference,
        },
      });
      return tx.notification.update({
        where: { id: item.id },
        data: {
          status: 'DELIVERED',
          deliveredAt: new Date(),
          attemptCount: attempt,
          providerReference: result.providerReference,
          lastErrorCode: null,
          lockToken: null,
          lockedUntil: null,
        },
      });
    });
  } catch {
    const delay = retryDelayMs(attempt);
    return db.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.notificationDeliveryAttempt.create({
        data: {
          notificationId: item.id,
          attemptNumber: attempt,
          status: 'FAILED',
          errorCode: 'PROVIDER_ERROR',
        },
      });
      return tx.notification.update({
        where: { id: item.id },
        data: {
          status: delay == null ? 'DEAD_LETTER' : 'RETRY_SCHEDULED',
          scheduledAt:
            delay == null ? item.scheduledAt : new Date(Date.now() + delay),
          attemptCount: attempt,
          lastErrorCode: 'PROVIDER_ERROR',
          lockToken: null,
          lockedUntil: null,
        },
      });
    });
  }
}

export async function claimDueEmailDeliveries(
  batchSize: number,
  client: Pick<Prisma.TransactionClient, '$queryRaw'> = db,
) {
  const limit = Math.max(1, Math.min(100, Math.trunc(batchSize)));
  // Notification leases are unique per row, including within a single batch.
  const batchToken = randomUUID();
  // These timestamp columns store UTC wall time, not the database session timezone.
  const rows = await client.$queryRaw<Array<{ id: string; lockToken: string }>>`
    WITH candidates AS (
      SELECT "id" FROM "Notification"
      WHERE "channel" = 'EMAIL'
        AND "scheduledAt" <= (statement_timestamp() AT TIME ZONE 'UTC')
        AND (
          "status" IN ('PENDING', 'RETRY_SCHEDULED')
          OR ("status" = 'PROCESSING' AND "lockedUntil" < (statement_timestamp() AT TIME ZONE 'UTC'))
        )
      ORDER BY "scheduledAt", "id"
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    UPDATE "Notification" AS n
    SET "status" = 'PROCESSING', "lockToken" = ${batchToken}::text || ':' || n."id",
        "lockedUntil" = (statement_timestamp() AT TIME ZONE 'UTC') + INTERVAL '5 minutes',
        "updatedAt" = statement_timestamp() AT TIME ZONE 'UTC'
    FROM candidates
    WHERE n."id" = candidates."id"
    RETURNING n."id", n."lockToken"
  `;
  return rows;
}
