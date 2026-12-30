import { createHmac, randomUUID } from 'node:crypto';
import { db } from '@luminol/database';
import { afterAll, expect, test, vi } from 'vitest';
import { consumePublicRateLimit } from './public-rate-limit.server';

const address = '2001:db8::1';
const secret = randomUUID();
const digest = createHmac('sha256', secret).update(address).digest('hex');
const key = `public:enquiries:${digest}`;
const certificateKey = `public:certificate:${digest}`;

afterAll(async () => {
  vi.unstubAllEnvs();
  if (process.env.TEST_DATABASE_URL) {
    await db.rateLimitBucket.deleteMany({
      where: { key: { in: [key, certificateKey] } },
    });
    await db.$disconnect();
  }
});

test.skipIf(!process.env.TEST_DATABASE_URL)(
  'enforces a single capped bucket under concurrent requests and resets it after expiry',
  async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('PUBLIC_API_RATE_LIMIT_SECRET', secret);
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        consumePublicRateLimit('enquiries', address, null),
      ),
    );
    expect(results.filter((result) => result === null)).toHaveLength(5);
    expect(
      results.filter((result) => result && 'retryAfter' in result),
    ).toHaveLength(5);
    expect(
      await db.rateLimitBucket.findUniqueOrThrow({ where: { key } }),
    ).toMatchObject({ count: 6 });
    await db.rateLimitBucket.update({
      where: { key },
      data: { windowEnd: new Date(0) },
    });
    await expect(
      consumePublicRateLimit('enquiries', address, null),
    ).resolves.toBeNull();
    expect(
      await db.rateLimitBucket.findUniqueOrThrow({ where: { key } }),
    ).toMatchObject({ count: 1 });
  },
);

test.skipIf(!process.env.TEST_DATABASE_URL)(
  'certificate lookups share a persistent capped bucket for the same peer',
  async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('PUBLIC_API_RATE_LIMIT_SECRET', secret);
    const results = await Promise.all(
      Array.from({ length: 25 }, () =>
        consumePublicRateLimit('certificate', address, null),
      ),
    );
    expect(results.filter((result) => result === null)).toHaveLength(20);
    expect(
      results.filter((result) => result && 'retryAfter' in result),
    ).toHaveLength(5);
    expect(
      await db.rateLimitBucket.findUniqueOrThrow({
        where: { key: certificateKey },
      }),
    ).toMatchObject({ count: 21 });
  },
);
