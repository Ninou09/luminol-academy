import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { expect, test } from 'vitest';

// This suite uses ONLY the explicitly supplied test DSN. Negative fixtures
// shadow the real table for one connection and vanish when that session ends.
const testUrl = process.env.TEST_DATABASE_URL;
test.skipIf(!testUrl)(
  'checks the migrated limiter and distinguishes missing and incompatible temp schemas, without writing buckets',
  async () => {
    const sql = await readFile(
      new URL('../operations/check-public-rate-limit.sql', import.meta.url),
      'utf8',
    );
    const client = new Client({
      connectionString: testUrl,
      connectionTimeoutMillis: 3_000,
    });
    await client.connect();
    try {
      await client.query(sql);
      await client.query('SET search_path = pg_temp');
      await expect(client.query(sql)).rejects.toMatchObject({
        message: 'limiter: table_missing_or_wrong_search_path',
      });
      await client.query('ROLLBACK');
      await client.query(
        'CREATE TEMP TABLE "RateLimitBucket" ("key" text NOT NULL)',
      );
      await expect(client.query(sql)).rejects.toMatchObject({
        message: 'limiter: schema_incompatible',
      });
      await client.query('ROLLBACK');
      await client.query(
        'ALTER TABLE "RateLimitBucket" ADD COLUMN "count" integer NOT NULL, ADD COLUMN "windowEnd" timestamp NOT NULL, ADD COLUMN "updatedAt" timestamp NOT NULL',
      );
      await expect(client.query(sql)).rejects.toMatchObject({
        message: 'limiter: conflict_key_missing',
      });
      await client.query('ROLLBACK');
      await client.query(
        'ALTER TABLE "RateLimitBucket" ADD PRIMARY KEY ("key")',
      );
      await client.query(sql);
      expect(
        (
          await client.query(
            'SELECT COUNT(*)::int AS n FROM pg_temp."RateLimitBucket"',
          )
        ).rows[0],
      ).toEqual({ n: 0 });
    } finally {
      // Also reset the session explicitly on single-connection embedded engines.
      try {
        await client.query('ROLLBACK');
        await client.query('DROP TABLE IF EXISTS pg_temp."RateLimitBucket"');
        await client.query('RESET search_path');
      } finally {
        await client.end();
      }
    }
  },
);
