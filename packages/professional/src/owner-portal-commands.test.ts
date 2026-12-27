import { describe, expect, it } from 'vitest';
import {
  assessOwnerAccessDecision,
  assessOwnerZoomPublication,
  ownerAccessDecisionContract,
  ownerZoomPublicationContract,
  type OwnerAccessDecision,
  type OwnerAccessFacts,
  type OwnerCommandHistory,
  type OwnerZoomPublication,
  type OwnerZoomFacts,
} from './owner-portal-commands';

const cuid = (letter: string) => 'c' + letter.repeat(24);
const uuid = (letter: string) =>
  letter.repeat(8) +
  '-' +
  letter.repeat(4) +
  '-4' +
  letter.repeat(3) +
  '-8' +
  letter.repeat(3) +
  '-' +
  letter.repeat(12);
const at = '2026-12-27T00:00:00.000Z';
const now = new Date('2026-12-27T00:30:00.000Z');
const binding = {
  learner_id: cuid('a'),
  enrollment_ref: cuid('b'),
  course_ref: cuid('c'),
  cohort_ref: cuid('d'),
};
const history = (): OwnerCommandHistory => ({
  commandReceipt: null,
  ownerDecisionReceipt: null,
  evidenceReceipt: null,
  latest: null,
});
const free: OwnerAccessDecision = {
  contract_version: 1,
  command_id: 'crm:access-decision:' + uuid('a'),
  owner_decision_ref: uuid('b'),
  scope: 'ACCOUNT_ADMINISTRATION_ONLY',
  ...binding,
  decision: 'GRANT_FREE',
  version: 1,
  decided_at: at,
};
const paid: OwnerAccessDecision = {
  ...free,
  decision: 'GRANT_PAID',
  evidence_ref: uuid('c'),
};
const facts = (patch: Partial<OwnerAccessFacts> = {}): OwnerAccessFacts => ({
  scope: 'SYNTHETIC_ONLY',
  ownerVerified: true,
  now,
  history: history(),
  binding,
  learnerActiveStudentOnly: true,
  coursePublished: true,
  cohortEligible: true,
  grantEligible: true,
  approvedBasis: 'GRANT_FREE',
  paidEvidence: null,
  ...patch,
});
const paidFacts = () =>
  facts({
    approvedBasis: 'GRANT_PAID',
    paidEvidence: { ...binding, reference: uuid('c'), sufficient: true },
  });
function next(
  command: OwnerAccessDecision,
  patch: Partial<OwnerAccessDecision> = {},
): OwnerAccessDecision {
  return {
    ...command,
    command_id: 'crm:access-decision:' + uuid('d'),
    owner_decision_ref: uuid('e'),
    version: 2,
    ...patch,
  };
}
const accepted = (command: OwnerAccessDecision | OwnerZoomPublication) => ({
  kind: 'ACCEPT',
  command,
  liveApplyEligible: false,
});
const rejected = (code: string) => ({
  kind: 'REJECT',
  code,
  liveApplyEligible: false,
});

describe('owner access decision inbox contract', () => {
  it('accepts only explicit verified owner and separately eligible approved basis', () => {
    expect(assessOwnerAccessDecision(free, facts())).toEqual(accepted(free));
    expect(
      assessOwnerAccessDecision(free, {
        ...facts(),
        scope: 'LIVE',
      } as unknown as OwnerAccessFacts),
    ).toEqual(rejected('NOT_SYNTHETIC'));
    expect(
      assessOwnerAccessDecision(free, facts({ ownerVerified: false })),
    ).toEqual(rejected('UNVERIFIED_OWNER'));
    expect(
      assessOwnerAccessDecision({ ...free, owner_verified: true }, facts()),
    ).toEqual(rejected('INVALID_COMMAND'));
    for (const patch of [
      { learnerActiveStudentOnly: false },
      { coursePublished: false },
      { cohortEligible: false },
      { grantEligible: false },
      { approvedBasis: null },
      { approvedBasis: 'GRANT_LEGACY' as const },
    ])
      expect(assessOwnerAccessDecision(free, facts(patch))).toEqual(
        rejected('INELIGIBLE_GRANT'),
      );
  });

  it('rejects wrong or ambiguous IDs, PII, unknown fields, wrong scope and dates', () => {
    for (const bad of [
      { ...free, learner_id: 'clerk_user' },
      { ...free, enrollment_ref: '123' },
      { ...free, enrollment_ref: free.learner_id },
      { ...free, owner_decision_ref: '1' },
      { ...free, command_id: 'crm:access-decision:abc' },
      { ...free, version: 0 },
      { ...free, version: 1.5 },
      { ...free, version: Number.MAX_SAFE_INTEGER + 1 },
      { ...free, decided_at: '2026-02-31T12:00:00.000Z' },
      { ...free, decided_at: '2026-12-27T00:00:00Z' },
      { ...free, contract_version: 2 },
      { ...free, scope: 'ZOOM_PUBLICATION_ONLY' },
      { ...free, email: 'person@example.test' },
      { ...free, amountMinor: 100000 },
      { ...free, decision: 'ACTIVE' },
      { ...free, evidence_ref: uuid('c') },
    ])
      expect(ownerAccessDecisionContract.safeParse(bad).success).toBe(false);
    expect(
      assessOwnerAccessDecision(
        { ...free, decided_at: '2099-12-27T00:00:00.000Z' },
        facts(),
      ),
    ).toEqual(rejected('INVALID_COMMAND'));
    expect(assessOwnerAccessDecision(free, facts({ binding: null }))).toEqual(
      rejected('BINDING_MISMATCH'),
    );
    for (const key of Object.keys(binding) as (keyof typeof binding)[])
      expect(
        assessOwnerAccessDecision({ ...free, [key]: cuid('f') }, facts()),
      ).toEqual(rejected('BINDING_MISMATCH'));
  });

  it('requires exact immutable separately verified sufficient payment allocation for paid access', () => {
    expect(
      ownerAccessDecisionContract.safeParse({ ...free, decision: 'GRANT_PAID' })
        .success,
    ).toBe(false);
    expect(assessOwnerAccessDecision(paid, paidFacts())).toEqual(
      accepted(paid),
    );
    for (const proof of [
      null,
      { ...binding, reference: uuid('c'), sufficient: false },
      { ...binding, reference: uuid('d'), sufficient: true },
      {
        ...binding,
        cohort_ref: cuid('f'),
        reference: uuid('c'),
        sufficient: true,
      },
      {
        ...binding,
        learner_id: cuid('f'),
        reference: uuid('c'),
        sufficient: true,
      },
    ])
      expect(
        assessOwnerAccessDecision(paid, {
          ...paidFacts(),
          paidEvidence: proof,
        }),
      ).toEqual(rejected('UNVERIFIED_PAYMENT'));
    expect(
      assessOwnerAccessDecision(paid, {
        ...paidFacts(),
        history: { ...history(), evidenceReceipt: { command: paid } },
      }),
    ).toEqual(rejected('EVIDENCE_CONFLICT'));
  });

  it('uses globally unique command/decision/evidence identifiers and acknowledges identical replay', () => {
    const replay = facts({
      history: {
        ...history(),
        commandReceipt: { command: free },
        latest: { command: free },
      },
    });
    expect(
      assessOwnerAccessDecision(free, {
        ...replay,
        binding: null,
        learnerActiveStudentOnly: false,
      }),
    ).toEqual({
      kind: 'REPLAY',
      command_id: free.command_id,
      liveApplyEligible: false,
    });
    expect(assessOwnerAccessDecision(free, replay)).toEqual({
      kind: 'REPLAY',
      liveApplyEligible: false,
      command_id: free.command_id,
    });
    const reordered = Object.fromEntries(Object.entries(free).reverse());
    expect(assessOwnerAccessDecision(reordered, replay)).toEqual({
      kind: 'REPLAY',
      liveApplyEligible: false,
      command_id: free.command_id,
    });
    expect(
      assessOwnerAccessDecision({ ...free, decision: 'GRANT_LEGACY' }, replay),
    ).toEqual(rejected('COMMAND_CONFLICT'));
    expect(
      assessOwnerAccessDecision(
        free,
        facts({
          history: { ...history(), ownerDecisionReceipt: { command: free } },
        }),
      ),
    ).toEqual(rejected('DECISION_CONFLICT'));
  });

  it('enforces next exact revision, same immutable binding and no stale or missing history', () => {
    expect(assessOwnerAccessDecision(next(free), facts())).toEqual(
      rejected('VERSION_GAP'),
    );
    const current = facts({
      history: { ...history(), latest: { command: free } },
    });
    expect(assessOwnerAccessDecision(next(free), current)).toEqual(
      accepted(next(free)),
    );
    expect(
      assessOwnerAccessDecision(next(free, { version: 1 }), current),
    ).toEqual(rejected('VERSION_CONFLICT'));
    expect(
      assessOwnerAccessDecision(next(free, { version: 3 }), current),
    ).toEqual(rejected('VERSION_GAP'));
    expect(
      assessOwnerAccessDecision(
        next(free, { decided_at: '2026-12-26T00:00:00.000Z' }),
        current,
      ),
    ).toEqual(rejected('STALE_VERSION'));
    expect(
      assessOwnerAccessDecision(
        free,
        facts({ history: { ...history(), latest: { command: next(free) } } }),
      ),
    ).toEqual(rejected('STALE_VERSION'));
    const changed = { ...binding, cohort_ref: cuid('f') };
    expect(
      assessOwnerAccessDecision(
        { ...next(free), ...changed },
        facts({
          binding: changed,
          history: { ...history(), latest: { command: free } },
        }),
      ),
    ).toEqual(rejected('BINDING_MISMATCH'));
  });

  it('permits terminal revoke before a grant or after learner deletion, never reactivates', () => {
    const revoke: OwnerAccessDecision = { ...free, decision: 'REVOKE' };
    const unavailable = facts({
      learnerActiveStudentOnly: false,
      coursePublished: false,
      cohortEligible: false,
      grantEligible: false,
      approvedBasis: null,
    });
    expect(assessOwnerAccessDecision(revoke, unavailable)).toEqual(
      accepted(revoke),
    );
    const later = next(free);
    expect(
      assessOwnerAccessDecision(
        later,
        facts({ history: { ...history(), latest: { command: revoke } } }),
      ),
    ).toEqual(rejected('TERMINAL_REVOCATION'));
    const terminal = next(revoke);
    expect(
      assessOwnerAccessDecision(
        free,
        facts({
          history: {
            ...history(),
            latest: { command: terminal },
            commandReceipt: { command: free },
          },
        }),
      ),
    ).toEqual({
      kind: 'REPLAY',
      liveApplyEligible: false,
      command_id: free.command_id,
    });
  });
});

const zoomBinding = {
  session_ref: cuid('e'),
  course_ref: binding.course_ref,
  cohort_ref: binding.cohort_ref,
  starts_at: '2026-12-27T01:00:00.000Z',
  ends_at: '2026-12-27T02:00:00.000Z',
};
const publish: OwnerZoomPublication = {
  contract_version: 1,
  command_id: 'crm:zoom-publication:' + uuid('a'),
  owner_decision_ref: uuid('b'),
  scope: 'ZOOM_PUBLICATION_ONLY',
  ...zoomBinding,
  version: 1,
  decided_at: at,
  decision: 'PUBLISH',
  participant_url: 'https://us06web.zoom.us/j/12345678901?pwd=AbC123',
};
const zoomFacts = (patch: Partial<OwnerZoomFacts> = {}): OwnerZoomFacts => ({
  scope: 'SYNTHETIC_ONLY',
  ownerVerified: true,
  now,
  history: history(),
  binding: zoomBinding,
  sessionScheduled: true,
  cohortActive: true,
  coursePublished: true,
  ...patch,
});
describe('owner Zoom publication inbox contract', () => {
  it('accepts only canonical participant URL, exact session binding, verified owner and eligible session', () => {
    expect(assessOwnerZoomPublication(publish, zoomFacts())).toEqual(
      accepted(publish),
    );
    expect(
      assessOwnerZoomPublication(publish, {
        ...zoomFacts(),
        scope: 'LIVE',
      } as unknown as OwnerZoomFacts),
    ).toEqual(rejected('NOT_SYNTHETIC'));
    expect(
      ownerZoomPublicationContract.safeParse({
        ...publish,
        session_ref: publish.cohort_ref,
      }).success,
    ).toBe(false);
    expect(
      assessOwnerZoomPublication(publish, zoomFacts({ ownerVerified: false })),
    ).toEqual(rejected('UNVERIFIED_OWNER'));
    for (const patch of [
      { sessionScheduled: false },
      { cohortActive: false },
      { coursePublished: false },
      { now: new Date(zoomBinding.ends_at) },
    ])
      expect(assessOwnerZoomPublication(publish, zoomFacts(patch))).toEqual(
        rejected('INELIGIBLE_SESSION'),
      );
    expect(
      assessOwnerZoomPublication(
        { ...publish, cohort_ref: cuid('f') },
        zoomFacts(),
      ),
    ).toEqual(rejected('BINDING_MISMATCH'));
    expect(
      assessOwnerZoomPublication(
        { ...publish, starts_at: '2026-12-27T00:55:00.000Z' },
        zoomFacts(),
      ),
    ).toEqual(rejected('BINDING_MISMATCH'));
    expect(
      assessOwnerZoomPublication(
        { ...publish, starts_at: zoomBinding.ends_at },
        zoomFacts(),
      ),
    ).toEqual(rejected('INVALID_COMMAND'));
  });

  it('rejects host/start credentials, wrong destinations, redirect, noncanonical or ambiguous URLs', () => {
    for (const value of [
      'https://zoom.us/s/12345678901',
      'https://zoom.us/start/12345678901',
      'https://zoom.us/j/12345678901?zak=host',
      'https://zoom.us/j/12345678901?pwd=x&zak=host',
      'https://zoom.us.example.com/j/12345678901',
      'http://zoom.us/j/12345678901',
      'https://u:p@zoom.us/j/12345678901',
      'https://zoom.us/j/12345678901?page=https://evil.example',
      'https://zoom.us/j/12345678901?pwd=x&pwd=y',
      ' https://zoom.us/j/12345678901 ',
      'https://zoom.us/j/12345678901?pwd=ab%2fcd',
    ])
      expect(
        ownerZoomPublicationContract.safeParse({
          ...publish,
          participant_url: value,
        }).success,
      ).toBe(false);
    expect(
      ownerZoomPublicationContract.safeParse({
        ...publish,
        learner_id: binding.learner_id,
      }).success,
    ).toBe(false);
    expect(
      ownerZoomPublicationContract.safeParse({
        ...publish,
        scope: 'ACCOUNT_ADMINISTRATION_ONLY',
      }).success,
    ).toBe(false);
  });

  it('allows unpublication after cancellation; new publication requires next version and fresh eligibility', () => {
    const rest = {
      ...zoomBinding,
      contract_version: 1 as const,
      scope: 'ZOOM_PUBLICATION_ONLY' as const,
      decided_at: at,
    };
    const unpublish: OwnerZoomPublication = {
      ...rest,
      command_id: 'crm:zoom-publication:' + uuid('d'),
      owner_decision_ref: uuid('e'),
      decision: 'UNPUBLISH',
      version: 2,
    };
    const latest = { ...history(), latest: { command: publish } };
    expect(
      assessOwnerZoomPublication(
        unpublish,
        zoomFacts({ history: latest, sessionScheduled: false }),
      ),
    ).toEqual(accepted(unpublish));
    expect(
      assessOwnerZoomPublication(
        { ...unpublish, participant_url: 'https://zoom.us/j/12345678901' },
        zoomFacts({ history: latest }),
      ),
    ).toEqual(rejected('INVALID_COMMAND'));
    const replay = {
      ...history(),
      commandReceipt: { command: publish },
      latest: { command: unpublish },
    };
    expect(
      assessOwnerZoomPublication(publish, zoomFacts({ history: replay })),
    ).toEqual({
      kind: 'REPLAY',
      liveApplyEligible: false,
      command_id: publish.command_id,
    });
    expect(
      assessOwnerZoomPublication(
        {
          ...publish,
          command_id: 'crm:zoom-publication:' + uuid('f'),
          owner_decision_ref: uuid('c'),
          version: 3,
        },
        zoomFacts({ history: latest }),
      ),
    ).toEqual(rejected('VERSION_GAP'));
  });
});
