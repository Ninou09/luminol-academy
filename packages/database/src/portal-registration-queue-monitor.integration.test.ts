import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { expect, test } from 'vitest';

const testUrl = process.env.TEST_DATABASE_URL;

test.skipIf(!testUrl)(
  'reports only aggregate registration readiness across database timezones',
  async () => {
    const url = new URL(testUrl!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      throw new Error('Use a disposable local PostgreSQL database');
    const sql = await readFile(
      new URL(
        '../operations/check-portal-registration-delivery.sql',
        import.meta.url,
      ),
      'utf8',
    );
    const client = new Client({
      connectionString: testUrl,
      connectionTimeoutMillis: 3000,
    });
    await client.connect();
    try {
      await client.query(
        'CREATE TEMP TABLE "PortalRegistrationOutbox" (LIKE public."PortalRegistrationOutbox" INCLUDING ALL)',
      );
      expect((await client.query(sql)).rows).toEqual([]);
      await client.query(`
        WITH clock AS (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS utc),
        fixture AS (
          SELECT *, 'c' || lpad(row_number() OVER ()::text, 24, '0') AS learner
          FROM (VALUES
            ('VERIFIED_STUDENT_REGISTERED', 'PENDING', 0, -5, NULL::int, NULL::text, NULL::text, NULL::int),
            ('VERIFIED_STUDENT_REGISTERED', 'PENDING', 0, 5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'PENDING', 2, -5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'PENDING', 3, -5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_DELETED', 'PENDING', 2, 5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_DELETED', 'PENDING', 1, -5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'PROCESSING', 1, -5, 5, 'active', NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'PROCESSING', 1, -5, -5, 'expired', NULL, NULL),
            ('VERIFIED_STUDENT_DELETED', 'PROCESSING', 1, -5, NULL, 'missing-expiry', NULL, NULL),
            ('VERIFIED_STUDENT_DELETED', 'PROCESSING', 1, -5, 5, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'NEEDS_REVIEW', 8, -5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_DELETED', 'NEEDS_REVIEW', 8, -5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'SUPERSEDED', 1, -5, NULL, NULL, NULL, NULL),
            ('VERIFIED_STUDENT_REGISTERED', 'DELIVERED', 1, -5, NULL, NULL, 'NEW', -1),
            ('VERIFIED_STUDENT_DELETED', 'DELIVERED', 1, -5, NULL, NULL, 'DELETED', -1),
            ('VERIFIED_STUDENT_DELETED', 'DELIVERED', 1, -5, NULL, NULL, 'NEW', -1),
            ('VERIFIED_STUDENT_REGISTERED', 'DELIVERED', 1, -5, NULL, NULL, NULL, NULL)
          ) AS f(event, status, attempts, due, lease, token, receipt, delivered)
        )
        INSERT INTO "PortalRegistrationOutbox" (
          "id", "learnerId", "event", "deliveryStatus", "attempts", "verifiedAt",
          "nextAttemptAt", "lockedUntil", "lockToken", "receiptStatus", "deliveredAt"
        )
        SELECT CASE WHEN event = 'VERIFIED_STUDENT_REGISTERED' THEN 'website:registration:'
                    ELSE 'website:registration-deleted:' END || learner,
               learner, event::"PortalRegistrationEvent", status::"PortalRegistrationDeliveryStatus",
               attempts, utc, utc + due * interval '1 minute', utc + lease * interval '1 minute',
               token, receipt, utc + delivered * interval '1 minute'
        FROM fixture CROSS JOIN clock
      `);
      for (const timezone of ['UTC', 'Etc/GMT-2', 'Etc/GMT+2']) {
        await client.query("SELECT set_config('TimeZone', $1, false)", [
          timezone,
        ]);
        const result = await client.query<{
          event: string;
          deliveryStatus: string;
          operationalState: string;
          count: string;
        }>(sql);
        expect(result.fields.map(({ name }) => name)).toEqual([
          'event',
          'deliveryStatus',
          'operationalState',
          'count',
        ]);
        const counts = Object.fromEntries(
          result.rows.map((row) => [
            `${row.event}:${row.deliveryStatus}:${row.operationalState}`,
            Number(row.count),
          ]),
        );
        expect(counts).toEqual({
          'VERIFIED_STUDENT_REGISTERED:PENDING:PENDING_DUE': 1,
          'VERIFIED_STUDENT_REGISTERED:PENDING:PENDING_SCHEDULED': 1,
          'VERIFIED_STUDENT_REGISTERED:PENDING:RETRY_DUE': 2,
          'VERIFIED_STUDENT_DELETED:PENDING:RETRY_SCHEDULED': 1,
          'VERIFIED_STUDENT_DELETED:PENDING:RETRY_DUE': 1,
          'VERIFIED_STUDENT_REGISTERED:PROCESSING:LEASE_ACTIVE': 1,
          'VERIFIED_STUDENT_REGISTERED:PROCESSING:LEASE_EXPIRED': 1,
          'VERIFIED_STUDENT_DELETED:PROCESSING:LEASE_INCOMPLETE': 2,
          'VERIFIED_STUDENT_REGISTERED:NEEDS_REVIEW:NEEDS_REVIEW': 1,
          'VERIFIED_STUDENT_DELETED:NEEDS_REVIEW:NEEDS_REVIEW': 1,
          'VERIFIED_STUDENT_REGISTERED:SUPERSEDED:SUPERSEDED': 1,
          'VERIFIED_STUDENT_REGISTERED:DELIVERED:RECEIPT_RECORDED': 1,
          'VERIFIED_STUDENT_DELETED:DELIVERED:RECEIPT_RECORDED': 1,
          'VERIFIED_STUDENT_REGISTERED:DELIVERED:RECEIPT_INCOMPLETE': 1,
          'VERIFIED_STUDENT_DELETED:DELIVERED:RECEIPT_INCOMPLETE': 1,
        });
        expect(
          Object.values(counts).reduce((sum, count) => sum + count, 0),
        ).toBe(17);
      }
    } finally {
      await client.end();
    }
  },
);
