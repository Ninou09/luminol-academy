import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client';

const learnerIdSchema = z.string().regex(/^c[a-z0-9]{24}$/);
const eventSchema = z.enum([
  'VERIFIED_STUDENT_REGISTERED',
  'VERIFIED_STUDENT_DELETED',
]);

type RegistrationEvent = z.infer<typeof eventSchema>;

function eventPrefix(event: RegistrationEvent) {
  return event === 'VERIFIED_STUDENT_REGISTERED'
    ? 'website:registration:'
    : 'website:registration-deleted:';
}

export function portalRegistrationEventId(
  learnerId: string,
  event: RegistrationEvent,
) {
  return eventPrefix(event) + learnerIdSchema.parse(learnerId);
}

export const portalRegistrationContract = z
  .strictObject({
    contract_version: z.literal(1),
    external_id: z.string(),
    learner_id: learnerIdSchema,
    event: eventSchema,
    verified_at: z.iso.datetime({ precision: 3 }),
    scope: z.literal('ACCOUNT_ADMINISTRATION_ONLY'),
  })
  .refine(
    ({ external_id, learner_id, event }) =>
      external_id === eventPrefix(event) + learner_id,
    { error: 'Registration event ID must match its subject and type.' },
  );

export function buildPortalRegistrationEvent(row: {
  id: string;
  learnerId: string;
  event: RegistrationEvent;
  verifiedAt: Date;
}) {
  return portalRegistrationContract.parse({
    contract_version: 1,
    external_id: row.id,
    learner_id: row.learnerId,
    event: row.event,
    verified_at: row.verifiedAt.toISOString(),
    scope: 'ACCOUNT_ADMINISTRATION_ONLY',
  });
}

function registrationCutoff(env: NodeJS.ProcessEnv) {
  const cutoff = z.iso
    .datetime({ precision: 3 })
    .safeParse(env.LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER);
  return cutoff.success ? new Date(cutoff.data) : null;
}

export function portalRegistrationCaptureEnabled(
  env: NodeJS.ProcessEnv = process.env,
) {
  return (
    env.LUMINOL_PORTAL_REGISTRATION_SYNC_ENABLED === '1' &&
    env.LUMINOL_PORTAL_REGISTRATION_NOTICE_VERIFIED === '1' &&
    env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_live_') === true &&
    registrationCutoff(env) !== null
  );
}

/**
 * Caller has already verified the current Clerk session and primary email;
 * createdAt must come from the authoritative provider identity response.
 * Lock the active account and recheck its exclusive student role. No identity,
 * contact, course or payment metadata is captured. This only records a local
 * event and has deliberately no network transport or credential.
 */
export async function captureVerifiedPortalRegistration(
  tx: Prisma.TransactionClient,
  learnerId: string,
  clerkId: string,
  providerCreatedAt: unknown,
  env: NodeJS.ProcessEnv = process.env,
): Promise<boolean> {
  const cutoff = registrationCutoff(env);
  if (
    !cutoff ||
    !portalRegistrationCaptureEnabled(env) ||
    typeof providerCreatedAt !== 'number' ||
    !Number.isSafeInteger(providerCreatedAt) ||
    providerCreatedAt < cutoff.getTime() ||
    providerCreatedAt > Date.now() ||
    !learnerIdSchema.safeParse(learnerId).success
  )
    return false;
  const active = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "User"
    WHERE "id" = ${learnerId} AND "clerkId" = ${clerkId} AND "deletedAt" IS NULL AND "createdAt" >= ${cutoff}
    FOR UPDATE
  `;
  if (active.length !== 1) return false;
  const eligible = await tx.user.findFirst({
    where: {
      id: learnerId,
      roles: {
        some: { role: { key: 'student' } },
        every: { role: { key: 'student' } },
      },
    },
    select: { id: true },
  });
  if (!eligible) return false;
  const count = await tx.$executeRaw`
    INSERT INTO "PortalRegistrationOutbox" ("id", "learnerId", "event", "verifiedAt")
    VALUES (
      ${portalRegistrationEventId(learnerId, 'VERIFIED_STUDENT_REGISTERED')},
      ${learnerId}, 'VERIFIED_STUDENT_REGISTERED', CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
    )
    ON CONFLICT ("id") DO NOTHING
  `;
  return count === 1;
}
