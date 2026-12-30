import { db } from '@luminol/database';
import { publicRateLimitFailure } from './public-rate-limit-failure';

/** One budget shared by every web instance using this environment's DB.
 * It contains no visitor identifier and survives client-limiter key rotation.
 */
export const ASSISTANT_PROVIDER_BUCKET_KEY =
  'public:assistant-provider:global-day-v1';

export type AssistantProviderReservation =
  { allowed: true } | { allowed: false; reason: 'exhausted' | 'unavailable' };

export async function reserveAssistantProviderCall(
  max: number,
  requestId: string | null,
): Promise<AssistantProviderReservation> {
  const unavailable = (
    reason:
      | ReturnType<typeof publicRateLimitFailure>
      | 'database_url_missing'
      | 'invalid_limit',
  ): AssistantProviderReservation => {
    console.error(
      JSON.stringify({
        event: 'assistant_provider_quota_unavailable',
        requestId,
        reason,
      }),
    );
    return { allowed: false, reason: 'unavailable' };
  };
  if (!Number.isSafeInteger(max) || max < 1 || max > 10_000)
    return unavailable('invalid_limit');
  // No non-production or per-process bypass: even staging calls can cost money.
  if (!process.env.DATABASE_URL?.trim())
    return unavailable('database_url_missing');
  try {
    const rows = await db.$transaction(
      async (transaction) => {
        await transaction.$queryRaw`SELECT set_config('statement_timeout', '300', true)`;
        // RateLimitBucket uses timezone-less PostgreSQL TIMESTAMP columns.
        // Explicit UTC conversion makes the day boundary independent of the
        // server, connection timezone and clocks of individual web instances.
        return transaction.$queryRaw<{ count: number }[]>`
          INSERT INTO "RateLimitBucket" ("key", "count", "windowEnd", "updatedAt")
          VALUES (
            ${ASSISTANT_PROVIDER_BUCKET_KEY}, 1,
            date_trunc('day', statement_timestamp() AT TIME ZONE 'UTC') + INTERVAL '1 day',
            statement_timestamp() AT TIME ZONE 'UTC'
          )
          ON CONFLICT ("key") DO UPDATE SET
            "count" = CASE
              WHEN "RateLimitBucket"."windowEnd" <= (statement_timestamp() AT TIME ZONE 'UTC')
              THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
            "windowEnd" = CASE
              WHEN "RateLimitBucket"."windowEnd" <= (statement_timestamp() AT TIME ZONE 'UTC')
              THEN EXCLUDED."windowEnd" ELSE "RateLimitBucket"."windowEnd" END,
            "updatedAt" = EXCLUDED."updatedAt"
          WHERE
            "RateLimitBucket"."windowEnd" <= (statement_timestamp() AT TIME ZONE 'UTC')
            OR "RateLimitBucket"."count" < ${max}::int
          RETURNING "count"
        `;
      },
      { maxWait: 1_500, timeout: 1_000 },
    );
    // No row means the current, locked bucket was already at its ceiling.
    // The failed attempt does not increment it or reset its window.
    return rows.length === 1 && rows[0]!.count <= max
      ? { allowed: true }
      : { allowed: false, reason: 'exhausted' };
  } catch (error) {
    return unavailable(publicRateLimitFailure(error));
  }
}
