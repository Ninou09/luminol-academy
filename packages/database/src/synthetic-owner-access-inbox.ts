import type { Pool, PoolClient, QueryResultRow } from 'pg';
import {
  assessOwnerAccessDecision,
  ownerAccessDecisionContract,
  type OwnerAccessDecision,
  type OwnerAccessFacts,
  type OwnerCommandHistory,
} from '@luminol/professional/owner-portal-commands';

type FixtureFacts = Omit<OwnerAccessFacts, 'history'>;
type Rejected = { kind: 'REJECT'; code: string; liveApplyEligible: false };
type Stored = {
  kind: 'ACCEPT' | 'REPLAY';
  command_id: string;
  liveApplyEligible: false;
};
const reject = (code: string): Rejected => ({
  kind: 'REJECT',
  code,
  liveApplyEligible: false,
});

type ReceiptRow = QueryResultRow & {
  commandId: string;
  contractVersion: number;
  scope: string;
  ownerDecisionRef: string;
  learnerId: string;
  enrollmentRef: string;
  courseRef: string;
  cohortRef: string;
  decision: string;
  version: string;
  decidedAt: Date;
  evidenceRef: string | null;
};

const columns = `"commandId", "contractVersion", "scope", "ownerDecisionRef",
  "learnerId", "enrollmentRef", "courseRef", "cohortRef", "decision",
  "version"::text AS "version", "decidedAt", "evidenceRef"`;

function decode(
  row: ReceiptRow | undefined,
): { command: OwnerAccessDecision } | null {
  if (!row) return null;
  return {
    command: ownerAccessDecisionContract.parse({
      contract_version: row.contractVersion,
      command_id: row.commandId,
      owner_decision_ref: row.ownerDecisionRef,
      scope: row.scope,
      learner_id: row.learnerId,
      enrollment_ref: row.enrollmentRef,
      course_ref: row.courseRef,
      cohort_ref: row.cohortRef,
      decision: row.decision,
      version: Number(row.version),
      decided_at: row.decidedAt.toISOString(),
      ...(row.evidenceRef === null ? {} : { evidence_ref: row.evidenceRef }),
    }),
  };
}

async function history(
  client: PoolClient,
  command: OwnerAccessDecision,
): Promise<OwnerCommandHistory> {
  const refs = await client.query<ReceiptRow>(
    `SELECT ${columns}
    FROM "SyntheticOwnerAccessReceipt"
    WHERE "commandId" = $1 OR "ownerDecisionRef" = $2 OR "evidenceRef" = $3`,
    [
      command.command_id,
      command.owner_decision_ref,
      command.evidence_ref ?? null,
    ],
  );
  const stream = await client.query<ReceiptRow>(
    `SELECT ${columns}
    FROM "SyntheticOwnerAccessReceipt" WHERE "enrollmentRef" = $1
    ORDER BY "SyntheticOwnerAccessReceipt"."version" DESC LIMIT 1`,
    [command.enrollment_ref],
  );
  return {
    commandReceipt: decode(
      refs.rows.find((row) => row.commandId === command.command_id),
    ),
    ownerDecisionReceipt: decode(
      refs.rows.find(
        (row) => row.ownerDecisionRef === command.owner_decision_ref,
      ),
    ),
    evidenceReceipt: decode(
      refs.rows.find(
        (row) =>
          row.evidenceRef !== null && row.evidenceRef === command.evidence_ref,
      ),
    ),
    latest: decode(stream.rows[0]),
  };
}

/**
 * Synthetic-only, not a package export and not callable from a live route.
 * Caller supplies a disposable local pool and synthetic facts. No default
 * DATABASE_URL is read, and no student/access/Zoom tables are touched.
 */
export async function recordSyntheticOwnerAccessReceipt(
  pool: Pool,
  input: unknown,
  facts: FixtureFacts,
): Promise<Stored | Rejected> {
  if (process.env.NODE_ENV !== 'test' || facts.scope !== 'SYNTHETIC_ONLY')
    return reject('NOT_SYNTHETIC');
  const parsed = ownerAccessDecisionContract.safeParse(input);
  if (!parsed.success) return reject('INVALID_COMMAND');
  if (!facts.ownerVerified) return reject('UNVERIFIED_OWNER');
  // Verify supplied connection explicitly targets a local disposable test DB,
  // rather than inheriting a live environment connection.
  try {
    const target = new URL(pool.options.connectionString ?? '');
    if (
      !['postgres:', 'postgresql:'].includes(target.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
      target.pathname !== '/luminol_owner_inbox_test' ||
      (pool.options.host !== undefined &&
        pool.options.host !== target.hostname) ||
      (pool.options.database !== undefined &&
        pool.options.database !== 'luminol_owner_inbox_test') ||
      target.search ||
      target.hash
    )
      return reject('NOT_SYNTHETIC');
  } catch {
    return reject('NOT_SYNTHETIC');
  }

  const command = parsed.data;
  let client: PoolClient;
  try {
    client = await pool.connect();
  } catch {
    return reject('STORAGE_UNAVAILABLE');
  }
  let destroy = false;
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    // All writes share one transaction-scoped lock: ensures globally unique
    // references across streams and consecutive per-enrollment decisions.
    await client.query("SET LOCAL lock_timeout = '5s'");
    await client.query("SET LOCAL statement_timeout = '10s'");
    await client.query('SELECT pg_advisory_xact_lock(1873407063, 50001)');
    const assessment = assessOwnerAccessDecision(command, {
      ...facts,
      history: await history(client, command),
    });
    if (assessment.kind === 'ACCEPT') {
      await client.query(
        `INSERT INTO "SyntheticOwnerAccessReceipt" (
        "commandId", "contractVersion", "scope", "ownerDecisionRef",
        "learnerId", "enrollmentRef", "courseRef", "cohortRef", "decision",
        "version", "decidedAt", "evidenceRef"
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          command.command_id,
          command.contract_version,
          command.scope,
          command.owner_decision_ref,
          command.learner_id,
          command.enrollment_ref,
          command.course_ref,
          command.cohort_ref,
          command.decision,
          command.version.toString(),
          command.decided_at,
          command.evidence_ref ?? null,
        ],
      );
    }
    await client.query('COMMIT');
    return assessment.kind === 'REJECT'
      ? assessment
      : {
          kind: assessment.kind,
          command_id: command.command_id,
          liveApplyEligible: false,
        };
  } catch {
    // Roll back before releasing a pooled connection. Do not expose SQL,
    // command references, payment evidence identifiers or internal details.
    try {
      await client.query('ROLLBACK');
    } catch {
      destroy = true;
    }
    return reject('STORAGE_UNAVAILABLE');
  } finally {
    client.release(destroy);
  }
}
