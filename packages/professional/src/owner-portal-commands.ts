import { z } from 'zod';
import { normalizeZoomParticipantUrl } from './zoom-participant-link';

const opaqueId = z.string().regex(/^c[a-z0-9]{24}$/);
const uuidText =
  '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const uuid = z.string().regex(new RegExp('^' + uuidText + '$'));
const version = z.int().positive().max(Number.MAX_SAFE_INTEGER);
const instant = z.iso
  .datetime({ precision: 3 })
  .refine(
    (value) =>
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString() === value,
  );
const decision = z.enum(['GRANT_PAID', 'GRANT_FREE', 'GRANT_LEGACY', 'REVOKE']);
const distinct = (...values: string[]) =>
  new Set(values).size === values.length;

export const ownerAccessDecisionContract = z
  .strictObject({
    contract_version: z.literal(1),
    command_id: z
      .string()
      .regex(new RegExp('^crm:access-decision:' + uuidText + '$')),
    owner_decision_ref: uuid,
    scope: z.literal('ACCOUNT_ADMINISTRATION_ONLY'),
    learner_id: opaqueId,
    enrollment_ref: opaqueId,
    course_ref: opaqueId,
    cohort_ref: opaqueId,
    decision,
    version,
    decided_at: instant,
    evidence_ref: uuid.optional(),
  })
  .refine(
    (command) =>
      (command.decision === 'GRANT_PAID') ===
      (command.evidence_ref !== undefined),
  )
  .refine((command) =>
    distinct(
      command.learner_id,
      command.enrollment_ref,
      command.course_ref,
      command.cohort_ref,
    ),
  );

const zoomFields = {
  contract_version: z.literal(1),
  command_id: z
    .string()
    .regex(new RegExp('^crm:zoom-publication:' + uuidText + '$')),
  owner_decision_ref: uuid,
  scope: z.literal('ZOOM_PUBLICATION_ONLY'),
  session_ref: opaqueId,
  course_ref: opaqueId,
  cohort_ref: opaqueId,
  version,
  decided_at: instant,
  starts_at: instant,
  ends_at: instant,
};
export const ownerZoomPublicationContract = z
  .discriminatedUnion('decision', [
    z.strictObject({
      ...zoomFields,
      decision: z.literal('PUBLISH'),
      participant_url: z
        .string()
        .refine((value) => normalizeZoomParticipantUrl(value) === value),
    }),
    z.strictObject({ ...zoomFields, decision: z.literal('UNPUBLISH') }),
  ])
  .refine(
    (command) =>
      Date.parse(command.starts_at) < Date.parse(command.ends_at) &&
      distinct(command.session_ref, command.course_ref, command.cohort_ref),
  );

export type OwnerAccessDecision = z.infer<typeof ownerAccessDecisionContract>;
export type OwnerZoomPublication = z.infer<typeof ownerZoomPublicationContract>;
type Command = OwnerAccessDecision | OwnerZoomPublication;
type RejectCode =
  | 'INVALID_COMMAND'
  | 'NOT_SYNTHETIC'
  | 'UNVERIFIED_OWNER'
  | 'COMMAND_CONFLICT'
  | 'DECISION_CONFLICT'
  | 'EVIDENCE_CONFLICT'
  | 'STALE_VERSION'
  | 'VERSION_CONFLICT'
  | 'VERSION_GAP'
  | 'BINDING_MISMATCH'
  | 'UNVERIFIED_PAYMENT'
  | 'INELIGIBLE_GRANT'
  | 'TERMINAL_REVOCATION'
  | 'INELIGIBLE_SESSION';

type Assessment =
  | { kind: 'ACCEPT'; command: Command; liveApplyEligible: false }
  | { kind: 'REPLAY'; command_id: string; liveApplyEligible: false }
  | { kind: 'REJECT'; code: RejectCode; liveApplyEligible: false };

const reject = (code: RejectCode): Assessment => ({
  kind: 'REJECT',
  code,
  liveApplyEligible: false,
});

/**
 * All records below are trusted server-side facts, never derived from the
 * incoming JSON. Future persistence must load them under a transaction/lock.
 * Synthetic-only assessment does not execute an entitlement or publication.
 */
type Receipt = {
  command: Command;
};
export type OwnerCommandHistory = {
  // Lookups must include both scopes and all prior accepted revisions.
  commandReceipt: Receipt | null;
  ownerDecisionReceipt: Receipt | null;
  evidenceReceipt: Receipt | null;
  // Authoritative current revision for this exact enrollment or session.
  latest: Receipt | null;
};
type Gate = {
  scope: 'SYNTHETIC_ONLY';
  ownerVerified: boolean;
  now: Date;
  history: OwnerCommandHistory;
};

function sameCommand(a: Command, b: Command) {
  // Receiver schema supplies stable field order; no arbitrary input keys.
  const schema =
    'learner_id' in a
      ? ownerAccessDecisionContract
      : ownerZoomPublicationContract;
  const first = schema.safeParse(a),
    second = schema.safeParse(b);
  return (
    first.success &&
    second.success &&
    JSON.stringify(first.data) === JSON.stringify(second.data)
  );
}

function checkHistory(
  command: Command,
  history: OwnerCommandHistory,
): Assessment | null {
  if (history.commandReceipt) {
    return sameCommand(history.commandReceipt.command, command)
      ? {
          kind: 'REPLAY',
          command_id: command.command_id,
          liveApplyEligible: false,
        }
      : reject('COMMAND_CONFLICT');
  }
  if (history.ownerDecisionReceipt) return reject('DECISION_CONFLICT');
  if (history.evidenceReceipt) return reject('EVIDENCE_CONFLICT');
  const current = history.latest?.command;
  if (current) {
    if (command.version < current.version) return reject('STALE_VERSION');
    if (command.version === current.version) return reject('VERSION_CONFLICT');
    if (command.version !== current.version + 1) return reject('VERSION_GAP');
    if (Date.parse(command.decided_at) < Date.parse(current.decided_at))
      return reject('STALE_VERSION');
  } else if (command.version !== 1) return reject('VERSION_GAP');
  return null;
}

type AccessBinding = Pick<
  OwnerAccessDecision,
  'learner_id' | 'enrollment_ref' | 'course_ref' | 'cohort_ref'
>;

function sameAccessBinding(
  command: OwnerAccessDecision,
  binding: AccessBinding,
) {
  return (
    command.learner_id === binding.learner_id &&
    command.enrollment_ref === binding.enrollment_ref &&
    command.course_ref === binding.course_ref &&
    command.cohort_ref === binding.cohort_ref
  );
}

export type OwnerAccessFacts = Gate & {
  binding: AccessBinding | null;
  learnerActiveStudentOnly: boolean;
  coursePublished: boolean;
  cohortEligible: boolean;
  // Eligibility derives from the existing non-expired enrollment and
  // separately approved policy, not from a command's claimed decision.
  grantEligible: boolean;
  approvedBasis: 'GRANT_PAID' | 'GRANT_FREE' | 'GRANT_LEGACY' | null;
  // A server-side verified payment allocation, tied to this exact binding.
  paidEvidence:
    (AccessBinding & { reference: string; sufficient: boolean }) | null;
};

export function assessOwnerAccessDecision(
  input: unknown,
  facts: OwnerAccessFacts,
): Assessment {
  if (facts.scope !== 'SYNTHETIC_ONLY') return reject('NOT_SYNTHETIC');
  const parsed = ownerAccessDecisionContract.safeParse(input);
  if (!parsed.success) return reject('INVALID_COMMAND');
  const command = parsed.data;
  if (!facts.ownerVerified) return reject('UNVERIFIED_OWNER');
  if (
    !Number.isFinite(facts.now.getTime()) ||
    Date.parse(command.decided_at) > facts.now.getTime()
  )
    return reject('INVALID_COMMAND');
  if (facts.history.commandReceipt) {
    return sameCommand(facts.history.commandReceipt.command, command)
      ? {
          kind: 'REPLAY',
          command_id: command.command_id,
          liveApplyEligible: false,
        }
      : reject('COMMAND_CONFLICT');
  }
  if (!facts.binding || !sameAccessBinding(command, facts.binding))
    return reject('BINDING_MISMATCH');
  const current = facts.history.latest?.command;
  if (
    current &&
    (!('learner_id' in current) || !sameAccessBinding(current, command))
  )
    return reject('BINDING_MISMATCH');
  const historyResult = checkHistory(command, facts.history);
  if (historyResult) return historyResult;
  if (current && 'learner_id' in current && current.decision === 'REVOKE')
    return reject('TERMINAL_REVOCATION');
  // Revocation is allowed even if the student is deleted or course unpublished.
  if (command.decision !== 'REVOKE') {
    if (
      !facts.learnerActiveStudentOnly ||
      !facts.coursePublished ||
      !facts.cohortEligible ||
      !facts.grantEligible ||
      facts.approvedBasis !== command.decision
    )
      return reject('INELIGIBLE_GRANT');
    if (command.decision === 'GRANT_PAID') {
      const proof = facts.paidEvidence;
      if (
        !proof ||
        !proof.sufficient ||
        proof.reference !== command.evidence_ref ||
        !sameAccessBinding(command, proof)
      )
        return reject('UNVERIFIED_PAYMENT');
    }
  }
  return { kind: 'ACCEPT', command, liveApplyEligible: false };
}

type ZoomBinding = Pick<
  OwnerZoomPublication,
  'session_ref' | 'course_ref' | 'cohort_ref' | 'starts_at' | 'ends_at'
>;

function sameZoomIdentity(command: OwnerZoomPublication, binding: ZoomBinding) {
  return (
    command.session_ref === binding.session_ref &&
    command.course_ref === binding.course_ref &&
    command.cohort_ref === binding.cohort_ref
  );
}

export type OwnerZoomFacts = Gate & {
  binding: ZoomBinding | null;
  sessionScheduled: boolean;
  cohortActive: boolean;
  coursePublished: boolean;
};

export function assessOwnerZoomPublication(
  input: unknown,
  facts: OwnerZoomFacts,
): Assessment {
  if (facts.scope !== 'SYNTHETIC_ONLY') return reject('NOT_SYNTHETIC');
  const parsed = ownerZoomPublicationContract.safeParse(input);
  if (!parsed.success) return reject('INVALID_COMMAND');
  const command = parsed.data;
  if (!facts.ownerVerified) return reject('UNVERIFIED_OWNER');
  if (
    !Number.isFinite(facts.now.getTime()) ||
    Date.parse(command.decided_at) > facts.now.getTime()
  )
    return reject('INVALID_COMMAND');
  if (facts.history.commandReceipt) {
    return sameCommand(facts.history.commandReceipt.command, command)
      ? {
          kind: 'REPLAY',
          command_id: command.command_id,
          liveApplyEligible: false,
        }
      : reject('COMMAND_CONFLICT');
  }
  if (
    !facts.binding ||
    !sameZoomIdentity(command, facts.binding) ||
    command.starts_at !== facts.binding.starts_at ||
    command.ends_at !== facts.binding.ends_at
  )
    return reject('BINDING_MISMATCH');
  const current = facts.history.latest?.command;
  if (
    current &&
    (!('session_ref' in current) || !sameZoomIdentity(current, command))
  )
    return reject('BINDING_MISMATCH');
  const historyResult = checkHistory(command, facts.history);
  if (historyResult) return historyResult;
  // Unpublish must be possible even after cancellation, expiry or withdrawal.
  if (
    command.decision === 'PUBLISH' &&
    (!facts.sessionScheduled ||
      !facts.cohortActive ||
      !facts.coursePublished ||
      Date.parse(command.ends_at) <= facts.now.getTime())
  )
    return reject('INELIGIBLE_SESSION');
  return { kind: 'ACCEPT', command, liveApplyEligible: false };
}
