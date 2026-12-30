import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type {
  OwnerAccessDecision,
  OwnerAccessFacts,
} from '@luminol/professional/owner-portal-commands';
import { recordSyntheticOwnerAccessReceipt } from './synthetic-owner-access-inbox';

const connectionString = process.env.SYNTHETIC_OWNER_INBOX_TEST_DATABASE_URL;
const suite = connectionString ? describe : describe.skip;
const cuid = (c: string) => 'c' + c.repeat(24);
const uuid = (c: string) =>
  `${c.repeat(8)}-${c.repeat(4)}-4${c.repeat(3)}-8${c.repeat(3)}-${c.repeat(12)}`;
const binding = {
  learner_id: cuid('a'),
  enrollment_ref: cuid('b'),
  course_ref: cuid('c'),
  cohort_ref: cuid('d'),
};
const base: OwnerAccessDecision = {
  contract_version: 1,
  command_id: 'crm:access-decision:' + uuid('a'),
  owner_decision_ref: uuid('b'),
  scope: 'ACCOUNT_ADMINISTRATION_ONLY',
  ...binding,
  decision: 'GRANT_FREE',
  version: 1,
  decided_at: '2026-12-27T00:00:00.000Z',
};
const facts: Omit<OwnerAccessFacts, 'history'> = {
  scope: 'SYNTHETIC_ONLY',
  ownerVerified: true,
  now: new Date('2026-12-27T12:00:00.000Z'),
  binding,
  learnerActiveStudentOnly: true,
  coursePublished: true,
  cohortEligible: true,
  grantEligible: true,
  approvedBasis: 'GRANT_FREE',
  paidEvidence: null,
};
const digest = (command: OwnerAccessDecision) =>
  createHash('sha256')
    .update(JSON.stringify(command, Object.keys(command).sort()), 'utf8')
    .digest('hex');
const next = (
  id: string,
  ref: string,
  version: number,
  patch: Partial<OwnerAccessDecision> = {},
): OwnerAccessDecision => ({
  ...base,
  command_id: 'crm:access-decision:' + uuid(id),
  owner_decision_ref: uuid(ref),
  version,
  ...patch,
});
suite('real disposable PostgreSQL synthetic access receipts', () => {
  let pool: Pool;
  beforeAll(async () => {
    const url = new URL(connectionString!);
    if (
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.pathname !== '/luminol_owner_inbox_test' ||
      url.search ||
      url.hash
    )
      throw new Error('Dedicated local synthetic test DB required');
    pool = new Pool({ connectionString });
    // A freshly migrated dedicated database is required; never clear data.
    const count = await pool.query(
      'SELECT count(*)::int AS n FROM "SyntheticOwnerAccessReceipt"',
    );
    expect(count.rows[0].n).toBe(0);
  });
  afterAll(async () => {
    await pool?.end();
  });
  it('serializes concurrent exact replay and keeps one durable record', async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        recordSyntheticOwnerAccessReceipt(pool, base, facts),
      ),
    );
    expect(results.filter((x) => x.kind === 'ACCEPT')).toHaveLength(1);
    expect(results.filter((x) => x.kind === 'REPLAY')).toHaveLength(7);
    expect(results.every((x) => !x.liveApplyEligible)).toBe(true);
    for (const result of results) {
      expect(result).toEqual({
        kind: result.kind,
        contract_version: 1,
        scope: 'ACCOUNT_ADMINISTRATION_ONLY',
        command_id: base.command_id,
        payload_sha256: digest(base),
        liveApplyEligible: false,
      });
    }
    expect(
      (
        await pool.query(
          'SELECT count(*)::int AS n FROM "SyntheticOwnerAccessReceipt"',
        )
      ).rows[0].n,
    ).toBe(1);
  });
  it('rejects conflicting duplicate, gap and same version under concurrency', async () => {
    const candidates = [
      { ...base, decided_at: '2026-12-27T01:00:00.000Z' },
      next('c', 'd', 3),
      next('e', 'f', 1),
      next('e', 'b', 2),
    ];
    const results = await Promise.all(
      candidates.map((x) => recordSyntheticOwnerAccessReceipt(pool, x, facts)),
    );
    expect(results.map((x) => 'code' in x && x.code)).toEqual([
      'COMMAND_CONFLICT',
      'VERSION_GAP',
      'VERSION_CONFLICT',
      'DECISION_CONFLICT',
    ]);
  });
  it('checks immutable binding and independent paid evidence; prevents reused evidence across enrollments', async () => {
    const paid = next('e', 'f', 2, {
      decision: 'GRANT_PAID',
      evidence_ref: uuid('1'),
    });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, paid, {
        ...facts,
        approvedBasis: 'GRANT_PAID',
        paidEvidence: null,
      }),
    ).toMatchObject({ code: 'UNVERIFIED_PAYMENT' });
    const evidence = { ...binding, reference: uuid('1'), sufficient: true };
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, paid, {
        ...facts,
        approvedBasis: 'GRANT_PAID',
        paidEvidence: evidence,
      }),
    ).toMatchObject({ kind: 'ACCEPT' });
    const binding2 = { ...binding, enrollment_ref: cuid('e') };
    const duplicateEvidence = next('2', '3', 1, {
      ...binding2,
      decision: 'GRANT_PAID',
      evidence_ref: uuid('1'),
    });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, duplicateEvidence, {
        ...facts,
        binding: binding2,
        approvedBasis: 'GRANT_PAID',
        paidEvidence: { ...binding2, reference: uuid('1'), sufficient: true },
      }),
    ).toMatchObject({ code: 'EVIDENCE_CONFLICT' });
    const changeBinding = next('2', '3', 3, { learner_id: cuid('f') });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, changeBinding, {
        ...facts,
        binding: { ...binding, learner_id: cuid('f') },
      }),
    ).toMatchObject({ code: 'BINDING_MISMATCH' });
  });
  it('makes revoke terminal while permitting historical exact replay without current enrollment', async () => {
    const revoke = next('4', '5', 3, { decision: 'REVOKE' });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, revoke, {
        ...facts,
        learnerActiveStudentOnly: false,
      }),
    ).toMatchObject({ kind: 'ACCEPT' });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, next('6', '7', 4), facts),
    ).toMatchObject({ code: 'TERMINAL_REVOCATION' });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, base, {
        ...facts,
        binding: null,
        learnerActiveStudentOnly: false,
      }),
    ).toEqual({
      kind: 'REPLAY',
      contract_version: 1,
      scope: 'ACCOUNT_ADMINISTRATION_ONLY',
      command_id: base.command_id,
      payload_sha256: digest(base),
      liveApplyEligible: false,
    });
    expect(
      (
        await pool.query(
          'SELECT count(*)::int AS n FROM "SyntheticOwnerAccessReceipt"',
        )
      ).rows[0].n,
    ).toBe(3);
  });
  it('rejects stale distinct revisions and a first revocation remains terminal', async () => {
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, next('8', '9', 2), facts),
    ).toMatchObject({ code: 'STALE_VERSION' });
    const binding3 = { ...binding, enrollment_ref: cuid('g') };
    const tombstone = next('a', 'b', 1, {
      ...binding3,
      command_id: 'crm:access-decision:' + uuid('c'),
      owner_decision_ref: uuid('4'),
      decision: 'REVOKE',
    });
    expect(
      await recordSyntheticOwnerAccessReceipt(pool, tombstone, {
        ...facts,
        binding: binding3,
        learnerActiveStudentOnly: false,
      }),
    ).toMatchObject({ kind: 'ACCEPT' });
    expect(
      await recordSyntheticOwnerAccessReceipt(
        pool,
        next('d', '2', 2, { ...binding3 }),
        { ...facts, binding: binding3 },
      ),
    ).toMatchObject({ code: 'TERMINAL_REVOCATION' });
  });
});
