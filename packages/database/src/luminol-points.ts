import type { PrismaClient } from '../generated/prisma/client';

type PointsClient = Pick<PrismaClient, '$queryRaw'>;
export type LuminolPointsBalance = {
  availablePoints: number;
  reviewRequired: boolean;
};

export function luminolPointsEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.LUMINOL_POINTS_ENABLED === '1';
}

function requireFeature(env: NodeJS.ProcessEnv) {
  if (!luminolPointsEnabled(env))
    throw new Error('Luminol Points are disabled');
}

function missingPointsSchema(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const { code, meta } = error as { code?: string; meta?: { code?: string } };
  return (
    code === 'P2021' ||
    code === 'P2022' ||
    (code === 'P2010' && ['42883', '42P01', '42703'].includes(meta?.code ?? ''))
  );
}

/** Only call with the server-authenticated student's own database User.id.
 * Feature-disabled and unmigrated previews must not query or expose a balance. */
export async function getLearnerPointsBalance(
  client: PointsClient,
  studentUserId: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<LuminolPointsBalance | null> {
  if (!luminolPointsEnabled(env)) return null;
  try {
    // Checking the function without invoking it makes the preview safe even
    // when the Prisma driver reports an unfamiliar missing-schema error.
    const readiness = await client.$queryRaw<{ ready: boolean }[]>`
      SELECT to_regprocedure('public.luminol_points_balance(text)') IS NOT NULL AS ready
    `;
    if (!readiness[0]?.ready) return null;
    const rows = await client.$queryRaw<LuminolPointsBalance[]>`
      SELECT * FROM public.luminol_points_balance(${studentUserId}::text)
    `;
    return rows[0] ?? null;
  } catch (error) {
    if (missingPointsSchema(error)) return null;
    throw error;
  }
}

/** Internal operator primitive, not a server action or API route.
 * The DB verifies the actor's current platform admin finance permission,
 * active learner, exact paid receipt, enrollment, and configured rule.
 * Do not pass an actor identity obtained from a client request. */
export async function awardLuminolPoints(
  client: PointsClient,
  input: { actorUserId: string; enrollmentId: string; paymentIntentId: string },
  env: NodeJS.ProcessEnv = process.env,
) {
  requireFeature(env);
  const rows = await client.$queryRaw<{ operationKey: string }[]>`
    SELECT public.luminol_points_award(${input.actorUserId}::text,
      ${input.enrollmentId}::text, ${input.paymentIntentId}::text) AS "operationKey"
  `;
  return rows[0]!.operationKey;
}

/** Internal, staff-reviewed reservation only. Does not grant a coupon,
 * material entitlement, cash benefit, or other fulfillment. */
export async function reserveLuminolPointsReward(
  client: PointsClient,
  input: {
    actorUserId: string;
    studentUserId: string;
    rewardId: string;
    requestId: string;
  },
  env: NodeJS.ProcessEnv = process.env,
) {
  requireFeature(env);
  const rows = await client.$queryRaw<{ operationKey: string }[]>`
    SELECT public.luminol_points_reserve(${input.actorUserId}::text, ${input.studentUserId}::text,
      ${input.rewardId}::text, ${input.requestId}::text) AS "operationKey"
  `;
  return rows[0]!.operationKey;
}

/** Internal operator compensation for a verified payment refund or an
 * unfulfilled reservation release; no deletion or mutation of ledger history. */
export async function compensateLuminolPointsEntry(
  client: PointsClient,
  input: { actorUserId: string; originalOperationKey: string },
  env: NodeJS.ProcessEnv = process.env,
) {
  requireFeature(env);
  const rows = await client.$queryRaw<{ operationKey: string }[]>`
    SELECT public.luminol_points_compensate(${input.actorUserId}::text,
      ${input.originalOperationKey}::text) AS "operationKey"
  `;
  return rows[0]!.operationKey;
}
