import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { expect, test } from 'vitest';

const testUrl = process.env.TEST_DATABASE_URL;

test.skipIf(!testUrl)(
  'checks intake schema and idempotency without reading or writing enquiry records',
  async () => {
    const sql = await readFile(
      new URL('../operations/check-public-enquiry.sql', import.meta.url),
      'utf8',
    );
    const client = new Client({
      connectionString: testUrl,
      connectionTimeoutMillis: 3_000,
    });
    await client.connect();
    try {
      await client.query(sql);
      // Session-local shadow of the real table; no public records are copied.
      await client.query(
        'CREATE TEMP TABLE "Enquiry" (LIKE public."Enquiry" INCLUDING ALL)',
      );
      await client.query(sql);
      await client.query(
        'ALTER TABLE pg_temp."Enquiry" DROP COLUMN "programmeSlug"',
      );
      await expect(client.query(sql)).rejects.toMatchObject({
        message: 'enquiry: schema_incompatible',
      });
      await client.query('ROLLBACK');
      await client.query('DROP TABLE pg_temp."Enquiry"');
      await client.query(
        'CREATE TEMP TABLE "Enquiry" (LIKE public."Enquiry" INCLUDING DEFAULTS)',
      );
      await expect(client.query(sql)).rejects.toMatchObject({
        message: 'enquiry: conflict_key_missing',
      });
      await client.query('ROLLBACK');
      await client.query(
        'ALTER TABLE pg_temp."Enquiry" ADD PRIMARY KEY ("id")',
      );
      await client.query(sql);
      expect(
        (await client.query('SELECT count(*)::int AS n FROM pg_temp."Enquiry"'))
          .rows[0],
      ).toEqual({ n: 0 });
    } finally {
      try {
        await client.query('ROLLBACK');
        await client.query('DROP TABLE IF EXISTS pg_temp."Enquiry"');
      } finally {
        await client.end();
      }
    }
  },
);
