import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { expect, test } from 'vitest';

const testUrl = process.env.TEST_DATABASE_URL;

test.skipIf(!testUrl)(
  'checks only aggregate queue health on a disposable session-local fixture',
  async () => {
    const url = new URL(testUrl!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      throw new Error('Use a disposable local PostgreSQL database');
    const sql = await readFile(
      new URL('../operations/check-crm-intake-queue.sql', import.meta.url),
      'utf8',
    );
    const client = new Client({
      connectionString: testUrl,
      connectionTimeoutMillis: 3000,
    });
    await client.connect();
    await client.query("SET TIME ZONE 'UTC'");
    try {
      await client.query(
        'CREATE TEMP TABLE "CrmIntakeOutbox" ("status" text, "nextAttemptAt" timestamp, "lockedUntil" timestamp)',
      );
      await client.query(sql);
      await client.query(`INSERT INTO "CrmIntakeOutbox" VALUES
      ('DELIVERED', now() - interval '1 day', null),
      ('PENDING', now() + interval '1 hour', null),
      ('PROCESSING', now(), now() + interval '1 hour')`);
      await client.query(sql);
      for (const [status, due, lease, expected] of [
        [
          'PENDING',
          "now() - interval '1 hour'",
          'null',
          'overdue: t, stale lease: f, manual review: f',
        ],
        [
          'PROCESSING',
          'now()',
          "now() - interval '1 hour'",
          'overdue: f, stale lease: t, manual review: f',
        ],
        [
          'PROCESSING',
          'now()',
          'null',
          'overdue: f, stale lease: t, manual review: f',
        ],
        [
          'NEEDS_REVIEW',
          'now()',
          'null',
          'overdue: f, stale lease: f, manual review: t',
        ],
      ] as const) {
        await client.query(
          `INSERT INTO "CrmIntakeOutbox" VALUES ($1, ${due}, ${lease})`,
          [status],
        );
        await expect(client.query(sql)).rejects.toThrow(expected);
        await client.query('ROLLBACK');
        await client.query(
          'DELETE FROM "CrmIntakeOutbox" WHERE status = $1 AND (status <> \'PROCESSING\' OR "lockedUntil" IS NULL OR "lockedUntil" < now())',
          [status],
        );
      }
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  },
);
