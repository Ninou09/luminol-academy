import { createHmac } from 'node:crypto';
import { db } from '@luminol/database';
import { publicRateLimitFailure } from './public-rate-limit-failure';

const limits = {
  enquiries: { max: 5, seconds: 900 },
  newsletter: { max: 3, seconds: 900 },
  assistant: { max: 30, seconds: 600 },
  certificate: { max: 20, seconds: 60 },
} as const;

export async function consumePublicRateLimit(
  route: keyof typeof limits,
  address: string | null,
  requestId: string | null,
): Promise<{ retryAfter: number } | { unavailable: true } | null> {
  if (
    route !== 'certificate' &&
    process.env.NODE_ENV !== 'production' &&
    process.env.VERCEL !== '1' &&
    !process.env.LUMINOL_TRUSTED_PROXY_SECRET
  ) {
    return null;
  }

  // Without a verified edge address, requests share a bucket instead of
  // bypassing the cap. A dedicated HMAC secret is recommended per environment.
  const secret =
    process.env.PUBLIC_API_RATE_LIMIT_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim() ||
    process.env.DATABASE_URL?.trim();
  const { max, seconds } = limits[route];
  const unavailable = (
    reason:
      | ReturnType<typeof publicRateLimitFailure>
      | 'database_url_missing'
      | 'empty_result',
  ) => {
    console.error(
      JSON.stringify({
        event: 'public_rate_limit_unavailable',
        route,
        requestId,
        reason,
      }),
    );
    return { unavailable: true } as const;
  };
  if (!process.env.DATABASE_URL?.trim() || !secret)
    return unavailable('database_url_missing');

  try {
    const digest = createHmac('sha256', secret)
      .update(address ?? 'unattributed')
      .digest('hex');
    const key = `public:${route}:${digest}`;
    const rows = await db.$transaction(
      async (transaction) => {
        await transaction.$queryRaw`SELECT set_config('statement_timeout', '300', true)`;
        return transaction.$queryRaw<{ count: number; retryAfter: number }[]>`
      INSERT INTO "RateLimitBucket" ("key", "count", "windowEnd", "updatedAt")
      VALUES (${key}, 1, statement_timestamp() + ${seconds}::int * INTERVAL '1 second', statement_timestamp())
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimitBucket"."windowEnd" <= statement_timestamp()
                       THEN 1 ELSE LEAST("RateLimitBucket"."count" + 1, ${max + 1}::int) END,
        "windowEnd" = CASE WHEN "RateLimitBucket"."windowEnd" <= statement_timestamp()
                           THEN EXCLUDED."windowEnd" ELSE "RateLimitBucket"."windowEnd" END,
        "updatedAt" = statement_timestamp()
      RETURNING "count", GREATEST(1, CEIL(EXTRACT(EPOCH FROM
        ("windowEnd" - statement_timestamp()))))::int AS "retryAfter"
      `;
      },
      // Pool acquisition is a separate budget from work after BEGIN. A cold
      // connection can exceed 500 ms even when the upsert itself is healthy.
      { maxWait: 1_500, timeout: 1_000 },
    );
    const bucket = rows[0];
    if (!bucket) return unavailable('empty_result');
    return bucket.count > max ? { retryAfter: bucket.retryAfter } : null;
  } catch (error) {
    return unavailable(publicRateLimitFailure(error));
  }
}
