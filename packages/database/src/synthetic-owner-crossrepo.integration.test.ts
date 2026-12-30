import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Pool } from 'pg';
import { describe, expect, it } from 'vitest';
import {
  ownerAccessDecisionContract,
  type OwnerAccessDecision,
  type OwnerAccessFacts,
} from '@luminol/professional/owner-portal-commands';
import { recordSyntheticOwnerAccessReceipt } from './synthetic-owner-access-inbox';

const crmRoot = process.env.SYNTHETIC_OWNER_CRM_CHECKOUT;
const databaseUrl = process.env.SYNTHETIC_OWNER_INBOX_TEST_DATABASE_URL;
const enabled = process.env.SYNTHETIC_OWNER_CROSSREPO === '1';
const suite = enabled ? describe : describe.skip;
const now = Date.parse('2026-12-27T14:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();
const uuid = (n: number) =>
  '00000000-0000-4000-8000-' + n.toString(16).padStart(12, '0');
const cuid = (c: string) => 'c' + c.repeat(24);
const crm = (kind: string, c: string) => `crm-${kind}-${c.repeat(32)}`;
const binding = {
  learnerId: cuid('a'),
  courseId: cuid('b'),
  cohortId: cuid('c'),
  enrollmentId: cuid('d'),
  crmContactReference: crm('contact', 'a'),
  crmCourseReference: crm('course', 'b'),
  crmCohortReference: crm('cohort', 'c'),
  crmEnrollmentReference: crm('enrollment', 'd'),
};
type Decision = OwnerAccessDecision['decision'];
function fixture(id: number, version: number, decision: Decision) {
  return {
    scope: 'SYNTHETIC_ONLY',
    asOfMs: now,
    owner: {
      role: 'admin',
      actorId: 7,
      configuredOwnerId: 7,
      boundOwnerId: 7,
      active: true,
    },
    association: {
      learnerId: binding.learnerId,
      crmContactReference: binding.crmContactReference,
      confirmedBy: 7,
      confirmedAt: iso(now - 3600000),
      everReviewed: true,
      registered: true,
      deleted: false,
      contactCurrent: true,
    },
    mapping: {
      status: 'OWNER_CONFIRMED',
      confirmedBy: 7,
      confirmedAt: iso(now - 1800000),
      binding: { ...binding },
      enrollmentCurrent: true,
    },
    request: {
      commandId: 'crm:access-decision:' + uuid(id),
      ownerDecisionRef: uuid(id + 1000),
      decision,
      version,
      decidedAt: iso(now),
      binding: { ...binding },
      confirmation: 'CONFIRM_EXACT_ACCESS_DECISION',
    },
    paymentEvidence:
      decision === 'GRANT_PAID'
        ? {
            scope: 'SYNTHETIC_ONLY',
            provenance: 'SYNTHETIC_INDEPENDENT_ATTESTATION',
            reference: uuid(id + 2000),
            binding: { ...binding },
            tuitionObligationReference: 'crm:tuition:fixture',
            termsVersion: 'approved:v1',
            status: 'FULLY_RECONCILED',
            financialStatus: 'NO_REFUND_OR_DISPUTE_CONFIRMED',
            verifiedAt: iso(now - 1000),
          }
        : null,
  };
}
type Facts = Omit<OwnerAccessFacts, 'history'>;
function portalFacts(input: ReturnType<typeof fixture>): Facts {
  const b = input.mapping.binding;
  const exact = {
    learner_id: b.learnerId,
    enrollment_ref: b.enrollmentId,
    course_ref: b.courseId,
    cohort_ref: b.cohortId,
  };
  return {
    scope: 'SYNTHETIC_ONLY',
    now: new Date(now),
    ownerVerified: true,
    binding: exact,
    learnerActiveStudentOnly: true,
    coursePublished: true,
    cohortEligible: true,
    grantEligible: true,
    approvedBasis:
      input.request.decision === 'REVOKE' ? null : input.request.decision,
    paidEvidence: input.paymentEvidence
      ? {
          ...exact,
          reference: input.paymentEvidence.reference,
          sufficient: true,
        }
      : null,
  };
}
const digest = (s: string) =>
  createHash('sha256').update(s, 'utf8').digest('hex');
function canonical(value: unknown): string {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(obj)
        .sort()
        .map((key) => JSON.stringify(key) + ':' + canonical(obj[key]))
        .join(',') +
      '}'
    );
  }
  return JSON.stringify(value);
}

suite(
  'synthetic cross-repo owner decision parity, no delivery or entitlement',
  () => {
    it('uses the actual CRM and Portal storage contracts across free, paid, revoke and replay', async () => {
      if (
        !crmRoot ||
        !databaseUrl ||
        Number(process.versions.node.split('.')[0]) < 24
      )
        throw new Error(
          'Explicit CRM checkout, local fixture database URL and Node 24 required',
        );
      const target = new URL(databaseUrl);
      if (
        !['postgres:', 'postgresql:'].includes(target.protocol) ||
        target.hostname !== '127.0.0.1' ||
        !target.port ||
        target.pathname !== '/luminol_owner_inbox_test' ||
        target.search ||
        target.hash ||
        target.password
      )
        throw new Error(
          'Dedicated passwordless loopback fixture database required',
        );
      // No application start, no real CRM DB, no external connector. Import only
      // the dedicated synthetic module from the explicitly requested checkout.
      const crmPath = realpathSync(
        resolve(crmRoot, 'server/synthetic-owner-access-outbox.mjs'),
      );
      const sqliteModule = 'node:sqlite';
      const { DatabaseSync } = (await import(
        /* @vite-ignore */ sqliteModule
      )) as {
        DatabaseSync: new (filename: string) => {
          prepare(sql: string): {
            get(...params: string[]): Record<string, unknown> | undefined;
            all(...params: string[]): Record<string, unknown>[];
          };
          close(): void;
        };
      };
      type OutboxReceipt = {
        deliveryState: string;
        payloadSha256: string;
        payload?: unknown;
      };
      type FixtureResult = {
        kind: string;
        liveDispatchEligible: false;
        liveAccessGranted: false;
        receipt: OutboxReceipt;
      };
      const { createSyntheticOwnerAccessOutbox } = (await import(
        /* @vite-ignore */ pathToFileURL(crmPath).href
      )) as {
        createSyntheticOwnerAccessOutbox(
          db: InstanceType<typeof DatabaseSync>,
          options: { enableSyntheticFixtures: true },
        ): {
          enqueue(input: ReturnType<typeof fixture>): FixtureResult;
          getReceipt(commandId: string): OutboxReceipt;
          verifyFixtureAcknowledgment(
            expectedCommandId: string,
            acknowledgment: unknown,
          ): {
            kind: string;
            reason?: string;
            liveDispatchEligible: false;
            liveAccessGranted: false;
          };
        };
      };
      const sqlite = new DatabaseSync(':memory:');
      const pg = new Pool({ connectionString: databaseUrl });
      try {
        const tables = await pg.query(
          "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
        );
        expect(tables.rows.map((r) => r.tablename)).toEqual([
          'SyntheticOwnerAccessReceipt',
        ]);
        expect(
          (
            await pg.query(
              'SELECT count(*)::int AS n FROM "SyntheticOwnerAccessReceipt"',
            )
          ).rows[0].n,
        ).toBe(0);
        const outbox = createSyntheticOwnerAccessOutbox(sqlite, {
          enableSyntheticFixtures: true,
        });
        const commandBytes = (input: ReturnType<typeof fixture>) => {
          const queued = outbox.enqueue(input);
          expect(queued.kind).toBe('fixture-enqueued');
          expect(queued.liveDispatchEligible).toBe(false);
          expect(queued.liveAccessGranted).toBe(false);
          expect(queued.receipt.deliveryState).toBe('NOT_SENT');
          expect(queued.receipt.payload).toBeUndefined();
          const row = sqlite
            .prepare(
              'SELECT payload_json,payload_sha256,delivery_state FROM synthetic_owner_access_outbox WHERE command_id=?',
            )
            .get(input.request.commandId);
          if (!row || typeof row.payload_json !== 'string')
            throw new Error('Missing local synthetic outbox row');
          const parsed = ownerAccessDecisionContract.parse(
            JSON.parse(row.payload_json),
          );
          expect(canonical(parsed)).toBe(row.payload_json);
          expect(digest(row.payload_json)).toBe(row.payload_sha256);
          expect(row.payload_sha256).toBe(queued.receipt.payloadSha256);
          expect(row.delivery_state).toBe('NOT_SENT');
          return { parsed, bytes: row.payload_json, receipt: queued.receipt };
        };
        const verify = (
          id: string,
          acknowledgment: unknown,
          receipt: OutboxReceipt,
          kind: 'ACCEPT' | 'REPLAY',
        ) => {
          expect(
            outbox.verifyFixtureAcknowledgment(id, acknowledgment),
          ).toEqual({
            kind: 'fixture-acknowledgment-matched',
            acknowledgmentKind: kind,
            receipt,
            liveDispatchEligible: false,
            liveAccessGranted: false,
          });
        };
        const free = fixture(1, 1, 'GRANT_FREE');
        const p1 = commandBytes(free);
        // One canonical payload from CRM, concurrently offered to actual local PG inbox.
        const attempts = await Promise.all(
          Array.from({ length: 8 }, () =>
            recordSyntheticOwnerAccessReceipt(
              pg,
              JSON.parse(p1.bytes),
              portalFacts(free),
            ),
          ),
        );
        expect(attempts.filter((x) => x.kind === 'ACCEPT')).toHaveLength(1);
        expect(attempts.filter((x) => x.kind === 'REPLAY')).toHaveLength(7);
        expect(attempts.every((x) => x.liveApplyEligible === false)).toBe(true);
        for (const response of attempts) {
          if (response.kind === 'REJECT') throw new Error('Unexpected reject');
          verify(p1.parsed.command_id, response, p1.receipt, response.kind);
        }
        const accepted = attempts.find(
          (response) => response.kind === 'ACCEPT',
        );
        if (!accepted) throw new Error('Missing fixture acceptance');
        expect(
          outbox.verifyFixtureAcknowledgment(p1.parsed.command_id, {
            ...accepted,
            payload_sha256: '0'.repeat(64),
          }),
        ).toMatchObject({ kind: 'review', reason: 'acknowledgment-conflict' });
        expect(
          (await outbox.getReceipt(free.request.commandId)).payloadSha256,
        ).toBe(p1.receipt.payloadSha256);

        const conflicting = { ...p1.parsed, decision: 'GRANT_LEGACY' };
        expect(
          await recordSyntheticOwnerAccessReceipt(
            pg,
            conflicting,
            portalFacts(free),
          ),
        ).toMatchObject({ kind: 'REJECT', code: 'COMMAND_CONFLICT' });
        const altered = fixture(1, 1, 'GRANT_LEGACY');
        expect(outbox.enqueue(altered).kind).toBe('review');

        const gap = fixture(3, 3, 'GRANT_FREE');
        expect(outbox.enqueue(gap).kind).toBe('review');
        expect(
          await recordSyntheticOwnerAccessReceipt(
            pg,
            {
              ...p1.parsed,
              command_id: gap.request.commandId,
              owner_decision_ref: gap.request.ownerDecisionRef,
              version: 3,
            },
            portalFacts(gap),
          ),
        ).toMatchObject({ code: 'VERSION_GAP' });

        const paid = fixture(2, 2, 'GRANT_PAID');
        const p2 = commandBytes(paid);
        expect(
          await recordSyntheticOwnerAccessReceipt(pg, JSON.parse(p2.bytes), {
            ...portalFacts(paid),
            paidEvidence: null,
          }),
        ).toMatchObject({ code: 'UNVERIFIED_PAYMENT' });
        const paidAck = await recordSyntheticOwnerAccessReceipt(
          pg,
          JSON.parse(p2.bytes),
          portalFacts(paid),
        );
        verify(p2.parsed.command_id, paidAck, p2.receipt, 'ACCEPT');
        expect(
          outbox.verifyFixtureAcknowledgment(p1.parsed.command_id, paidAck),
        ).toMatchObject({ kind: 'review', reason: 'acknowledgment-conflict' });

        const revoke = fixture(4, 3, 'REVOKE');
        const p3 = commandBytes(revoke);
        const revokeAck = await recordSyntheticOwnerAccessReceipt(
          pg,
          JSON.parse(p3.bytes),
          { ...portalFacts(revoke), learnerActiveStudentOnly: false },
        );
        verify(p3.parsed.command_id, revokeAck, p3.receipt, 'ACCEPT');
        const after = fixture(5, 4, 'GRANT_FREE');
        expect(outbox.enqueue(after).kind).toBe('review');
        expect(
          await recordSyntheticOwnerAccessReceipt(
            pg,
            {
              ...p1.parsed,
              command_id: after.request.commandId,
              owner_decision_ref: after.request.ownerDecisionRef,
              version: 4,
            },
            portalFacts(after),
          ),
        ).toMatchObject({ code: 'TERMINAL_REVOCATION' });
        expect(outbox.enqueue(free)).toMatchObject({
          kind: 'fixture-replayed',
          receipt: p1.receipt,
        });
        const replay = await recordSyntheticOwnerAccessReceipt(
          pg,
          JSON.parse(p1.bytes),
          {
            ...portalFacts(free),
            binding: null,
            learnerActiveStudentOnly: false,
          },
        );
        verify(p1.parsed.command_id, replay, p1.receipt, 'REPLAY');

        const rows = await pg.query(
          `SELECT "commandId","contractVersion","scope","ownerDecisionRef","learnerId","enrollmentRef","courseRef","cohortRef","decision","version"::text AS "version","decidedAt","evidenceRef" FROM "SyntheticOwnerAccessReceipt" ORDER BY "SyntheticOwnerAccessReceipt"."version"`,
        );
        const stored = rows.rows.map((r) => ({
          contract_version: r.contractVersion,
          command_id: r.commandId,
          owner_decision_ref: r.ownerDecisionRef,
          scope: r.scope,
          learner_id: r.learnerId,
          enrollment_ref: r.enrollmentRef,
          course_ref: r.courseRef,
          cohort_ref: r.cohortRef,
          decision: r.decision,
          version: Number(r.version),
          decided_at: r.decidedAt.toISOString(),
          ...(r.evidenceRef === null ? {} : { evidence_ref: r.evidenceRef }),
        }));
        expect(
          stored.map((x) => canonical(ownerAccessDecisionContract.parse(x))),
        ).toEqual([p1.bytes, p2.bytes, p3.bytes]);
        expect(
          sqlite
            .prepare(
              'SELECT delivery_state FROM synthetic_owner_access_outbox ORDER BY command_id',
            )
            .all()
            .map((row) => row.delivery_state),
        ).toEqual(['NOT_SENT', 'NOT_SENT', 'NOT_SENT']);
        expect(
          (
            await pg.query(
              "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
            )
          ).rows.map((r) => r.tablename),
        ).toEqual(['SyntheticOwnerAccessReceipt']);
      } finally {
        sqlite.close();
        await pg.end();
      }
    });
  },
);
