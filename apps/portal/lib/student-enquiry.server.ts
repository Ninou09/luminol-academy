import 'server-only';

import { createHash } from 'node:crypto';
import { clerkClient } from '@clerk/nextjs/server';
import { crmIntakeConfig, db, buildCrmIntakePayload } from '@luminol/database';
import { hasStudentRequestDeliveryReceipt } from './student-request-presentation';
import type { Locale } from '@luminol/localization';
import {
  buildStudentEnquiry,
  studentEnquiriesWhere,
  studentEnquiryId,
  type StudentEnquiryInput,
} from './student-enquiry';

// Explicit rollout gates shared with the public intake worker. Until the
// standalone CRM has a verified v2 receiver, this new write path is disabled.
export function studentEnquiryHistoryEnabled() {
  return process.env.LUMINOL_PORTAL_ENQUIRIES_ENABLED === '1';
}

export function studentEnquiriesEnabled() {
  return (
    studentEnquiryHistoryEnabled() &&
    process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
    process.env.LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED === '1' &&
    crmIntakeConfig().enabled
  );
}

type SessionUser = { id: string; clerkId: string };
export async function saveStudentEnquiry(
  user: SessionUser,
  input: StudentEnquiryInput,
  locale: Locale,
) {
  if (!studentEnquiriesEnabled()) return 'unavailable' as const;
  const provider = await clerkClient();
  const identity = await provider.users.getUser(user.clerkId);
  const email = identity.emailAddresses.find(
    (e) => e.id === identity.primaryEmailAddressId,
  );
  if (
    identity.id !== user.clerkId ||
    !email ||
    email.verification?.status !== 'verified'
  )
    return 'profile' as const;
  const name = [identity.firstName, identity.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const data = buildStudentEnquiry(
    input,
    { id: user.id, name, email: email.emailAddress },
    locale,
  );
  if (!data) return 'profile' as const;
  const id = studentEnquiryId(user.id, input);

  // The stable operation ID scopes retries to the authenticated user and
  // programme. Limit new requests per account; existing retries are safe.
  const existing = await db.enquiry.findFirst({
    where: { id, ...studentEnquiriesWhere(user.id) },
    select: { id: true },
  });
  if (existing) return 'saved' as const;
  const key =
    'portal-enquiry:' + createHash('sha256').update(user.id).digest('hex');
  const buckets = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitBucket" ("key","count","windowEnd","updatedAt")
    VALUES (${key}, 1, statement_timestamp() + INTERVAL '15 minutes', statement_timestamp())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."windowEnd" <= statement_timestamp()
                   THEN 1 ELSE LEAST("RateLimitBucket"."count" + 1, 6) END,
      "windowEnd" = CASE WHEN "RateLimitBucket"."windowEnd" <= statement_timestamp()
                   THEN EXCLUDED."windowEnd" ELSE "RateLimitBucket"."windowEnd" END,
      "updatedAt" = statement_timestamp()
    RETURNING "count"`;
  if (!buckets[0]) return 'unavailable' as const;
  if (buckets[0].count > 5) return 'limit' as const;
  const createdAt = new Date();
  const payload = buildCrmIntakePayload({ ...data, id, createdAt });
  if (!payload) return 'unavailable' as const;
  const saved = await db.$transaction(async (tx) => {
    // The account tombstone and a new request must have a definite order.
    // Lock the active subject before persisting the enquiry and its ownership.
    const active = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "User"
      WHERE "id" = ${user.id} AND "clerkId" = ${user.clerkId}
        AND "deletedAt" IS NULL
      FOR UPDATE
    `;
    if (active.length !== 1) return false;
    const inserted = await tx.enquiry.createMany({
      data: { ...data, id, createdAt },
      skipDuplicates: true,
    });
    if (inserted.count !== 1)
      return Boolean(
        await tx.enquiry.findFirst({
          where: { id, ...studentEnquiriesWhere(user.id) },
          select: { id: true },
        }),
      );
    await tx.studentEnquiryRequest.create({
      data: { enquiryId: id, userId: user.id },
    });
    await tx.crmIntakeOutbox.create({
      data: { enquiryId: id, payload, status: 'PENDING' },
    });
    return true;
  });
  return saved ? ('saved' as const) : ('unavailable' as const);
}

export async function getStudentEnquiries(userId: string) {
  const rows = await db.enquiry.findMany({
    where: studentEnquiriesWhere(userId),
    select: {
      id: true,
      programmeSlug: true,
      programmeTitleSnapshot: true,
      status: true,
      createdAt: true,
      studentRequest: { select: { crmStatus: true } },
      crmIntake: {
        select: { status: true, receiptId: true, deliveredAt: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return rows.map(({ studentRequest, crmIntake, ...row }) => ({
    ...row,
    status:
      row.status === 'CLOSED'
        ? row.status
        : (studentRequest?.crmStatus ?? row.status),
    deliveryStatus: crmIntake?.status ?? null,
    deliveryReceiptRecorded: hasStudentRequestDeliveryReceipt(crmIntake),
  }));
}
