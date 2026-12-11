import { createHmac } from 'node:crypto';
import { db } from '@luminol/database';

const limits = {
  enquiries: { max: 5, seconds: 900 },
  newsletter: { max: 3, seconds: 900 },
  assistant: { max: 30, seconds: 600 },
} as const;

export async function consumePublicRateLimit(
  route: keyof typeof limits,
  address: string | null,
  requestId: string | null,
): Promise<{ retryAfter: number } | { unavailable: true } | null> {
  if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
    return null;
  }

  // Local production builds do not have a trusted source-IP header. Hosted
  // requests with missing edge metadata share a bucket instead of bypassing it.
  const secret =
    process.env.PUBLIC_API_RATE_LIMIT_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim() ||
    process.env.DATABASE_URL?.trim();
  const { max, seconds } = limits[route];

  try {
    if (!secret) throw new Error('Missing rate limit secret');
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
      { maxWait: 500, timeout: 1_000 },
    );
    const bucket = rows[0];
    if (!bucket) throw new Error('Missing rate limit bucket');
    return bucket.count > max ? { retryAfter: bucket.retryAfter } : null;
  } catch {
    console.error(
      JSON.stringify({
        event: 'public_rate_limit_unavailable',
        route,
        requestId,
      }),
    );
    return { unavailable: true };
  }
}
