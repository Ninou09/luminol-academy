import { db } from '@luminol/database';
import { afterAll, expect, test } from 'vitest';
import {
  ASSISTANT_PROVIDER_BUCKET_KEY,
  reserveAssistantProviderCall,
} from './assistant-provider-quota.server';

// Only the same explicitly configured ephemeral test database is permitted.
const isolated =
  !!process.env.TEST_DATABASE_URL &&
  process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const key = ASSISTANT_PROVIDER_BUCKET_KEY;

afterAll(async () => {
  if (!isolated) return;
  await db.rateLimitBucket.deleteMany({ where: { key } });
  await db.$disconnect();
});

test.skipIf(!isolated)(
  'reserves one shared UTC-day bucket atomically and never resets on cap changes',
  async () => {
    await db.rateLimitBucket.deleteMany({ where: { key } });
    // Warm the same ephemeral pool before the concurrent reservations.
    await db.$queryRaw`SELECT 1`;
    const results = await Promise.all(
      Array.from({ length: 8 }, () => reserveAssistantProviderCall(3, null)),
    );
    expect(results.filter((result) => result.allowed)).toHaveLength(3);
    expect(
      results.filter(
        (result) => !result.allowed && result.reason === 'exhausted',
      ),
    ).toHaveLength(5);
    const original = await db.rateLimitBucket.findUniqueOrThrow({
      where: { key },
    });
    expect(original.count).toBe(3);
    expect(original.windowEnd.getUTCHours()).toBe(0);
    expect(original.windowEnd.getUTCMinutes()).toBe(0);
    expect(original.windowEnd.getUTCSeconds()).toBe(0);
    await expect(reserveAssistantProviderCall(2, null)).resolves.toEqual({
      allowed: false,
      reason: 'exhausted',
    });
    expect(
      await db.rateLimitBucket.findUniqueOrThrow({ where: { key } }),
    ).toMatchObject({ count: 3, windowEnd: original.windowEnd });
    await db.rateLimitBucket.update({
      where: { key },
      data: { windowEnd: new Date(0) },
    });
    await expect(reserveAssistantProviderCall(2, null)).resolves.toEqual({
      allowed: true,
    });
    expect(
      await db.rateLimitBucket.findUniqueOrThrow({ where: { key } }),
    ).toMatchObject({ count: 1 });
  },
);
