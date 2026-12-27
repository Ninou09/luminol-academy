/** Synthetic-only immutable ledger model; never authorizes or persists real rewards.
 * Keys in this model are fictional opaque references, not raw provider identities. */
export const PROPOSED_WELCOME_CAP = 20;
export const PROPOSED_ATTENDANCE_CAP = 100;
export type SyntheticPolicy = {
  version: string;
  enabled: boolean;
  approvedForSimulation: boolean;
  welcomeAmount: number;
  attendanceAmount: number;
};
type Evidence =
  | {
      kind: 'WELCOME';
      learnerId: string;
      subjectClaimRef: string;
      firstVerifiedSignup: boolean;
    }
  | {
      kind: 'ATTENDANCE';
      learnerId: string;
      enrollmentId: string;
      sessionId: string;
      paymentAllocationRef: string;
      verifiedPaidAttendance: boolean;
    };
type Earn = {
  kind: 'WELCOME' | 'ATTENDANCE';
  evidenceKey: string;
  learnerId: string;
  points: number;
  policyVersion: string;
  paymentAllocationRef?: string;
  sessionId?: string;
};
type Reversal = {
  kind: 'ATTENDANCE_REVERSAL';
  evidenceKey: string;
  originalKey: string;
  learnerId: string;
  points: number;
  reason: 'confirmed-refund' | 'approved-attendance-correction';
};
export type Entry = Readonly<Earn | Reversal>;
export type Ledger = Readonly<{ revision: number; entries: readonly Entry[] }>;
type Command =
  | {
      kind: 'award';
      provenance: 'synthetic' | 'verified-live' | 'unknown';
      policy: SyntheticPolicy | null;
      evidence: Evidence;
    }
  | {
      kind: 'reverse';
      provenance: 'synthetic' | 'verified-live' | 'unknown';
      originalKey: string;
      approved: boolean;
      reason: 'confirmed-refund' | 'approved-attendance-correction';
      paymentAllocationRef?: string;
    };
type Outcome = {
  state: Ledger;
  result: 'recorded' | 'duplicate' | 'retry' | 'rejected';
};
const validRef = (value: string) =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const amount = (value: number, cap: number) =>
  Number.isSafeInteger(value) && value >= 1 && value <= cap;
export const emptySyntheticLedger = (): Ledger =>
  Object.freeze({ revision: 0, entries: Object.freeze([]) });

export function applySyntheticCoinCommand(
  state: Ledger,
  expectedRevision: number,
  command: Command,
): Outcome {
  const done = (result: Outcome['result']): Outcome => ({ state, result });
  if (
    command.provenance !== 'synthetic' ||
    !Number.isSafeInteger(state.revision) ||
    state.revision < 0
  )
    return done('rejected');
  if (expectedRevision !== state.revision) return done('retry');
  const append = (entry: Entry): Outcome => ({
    state: Object.freeze({
      revision: state.revision + 1,
      entries: Object.freeze([...state.entries, Object.freeze(entry)]),
    }),
    result: 'recorded',
  });
  if (command.kind === 'award') {
    const { policy, evidence } = command;
    if (
      !policy ||
      policy.enabled !== true ||
      policy.approvedForSimulation !== true ||
      !validRef(policy.version) ||
      !amount(policy.welcomeAmount, PROPOSED_WELCOME_CAP) ||
      !amount(policy.attendanceAmount, PROPOSED_ATTENDANCE_CAP) ||
      !validRef(evidence.learnerId)
    )
      return done('rejected');
    let evidenceKey: string;
    let entry: Earn;
    if (evidence.kind === 'WELCOME') {
      if (
        evidence.firstVerifiedSignup !== true ||
        !validRef(evidence.subjectClaimRef)
      )
        return done('rejected');
      evidenceKey = `welcome:${evidence.subjectClaimRef}`;
      entry = {
        kind: 'WELCOME',
        evidenceKey,
        learnerId: evidence.learnerId,
        points: policy.welcomeAmount,
        policyVersion: policy.version,
      };
    } else {
      if (
        evidence.verifiedPaidAttendance !== true ||
        !validRef(evidence.enrollmentId) ||
        !validRef(evidence.sessionId) ||
        !validRef(evidence.paymentAllocationRef)
      )
        return done('rejected');
      evidenceKey = `attendance:${evidence.enrollmentId}:${evidence.sessionId}`;
      entry = {
        kind: 'ATTENDANCE',
        evidenceKey,
        learnerId: evidence.learnerId,
        points: policy.attendanceAmount,
        policyVersion: policy.version,
        paymentAllocationRef: evidence.paymentAllocationRef,
        sessionId: evidence.sessionId,
      };
    }
    const prior = state.entries.find((row) => row.evidenceKey === evidenceKey);
    if (prior)
      return done(
        prior.kind !== 'ATTENDANCE_REVERSAL' &&
          prior.kind === entry.kind &&
          prior.learnerId === entry.learnerId &&
          prior.paymentAllocationRef === entry.paymentAllocationRef
          ? 'duplicate'
          : 'rejected',
      );
    // Same learner cannot obtain another welcome by supplying a different claim ref.
    if (
      entry.kind === 'WELCOME' &&
      state.entries.some(
        (row) => row.kind === 'WELCOME' && row.learnerId === entry.learnerId,
      )
    )
      return done('rejected');
    if (
      entry.kind === 'ATTENDANCE' &&
      state.entries.some(
        (row) =>
          row.kind === 'ATTENDANCE' &&
          row.learnerId === entry.learnerId &&
          row.sessionId === entry.sessionId,
      )
    )
      return done('rejected');
    return append(entry);
  }
  if (
    command.approved !== true ||
    !['confirmed-refund', 'approved-attendance-correction'].includes(
      command.reason,
    )
  )
    return done('rejected');
  const prior = state.entries.find(
    (row) => row.evidenceKey === command.originalKey,
  );
  if (
    !prior ||
    prior.kind !== 'ATTENDANCE' ||
    (command.reason === 'confirmed-refund' &&
      (!command.paymentAllocationRef ||
        command.paymentAllocationRef !== prior.paymentAllocationRef))
  )
    return done('rejected');
  const key = `reverse:${prior.evidenceKey}`;
  const reversal = state.entries.find((row) => row.evidenceKey === key);
  if (reversal)
    return done(
      reversal.kind === 'ATTENDANCE_REVERSAL' &&
        reversal.reason === command.reason
        ? 'duplicate'
        : 'rejected',
    );
  return append({
    kind: 'ATTENDANCE_REVERSAL',
    evidenceKey: key,
    originalKey: prior.evidenceKey,
    learnerId: prior.learnerId,
    points: -prior.points,
    reason: command.reason,
  });
}

/** Synthetic-only read projection, NOT a production wallet balance. */
export function syntheticLedgerTotal(state: Ledger, learnerId: string) {
  return state.entries
    .filter((row) => row.learnerId === learnerId)
    .reduce((sum, row) => sum + row.points, 0);
}
