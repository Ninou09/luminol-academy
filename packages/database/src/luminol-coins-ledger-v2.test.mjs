import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySyntheticCoinCommand as apply,
  emptySyntheticLedger,
  syntheticLedgerTotal,
} from './luminol-coins-ledger-v2.ts';
const policy = () => ({
  version: 'v1',
  enabled: true,
  approvedForSimulation: true,
  welcomeAmount: 20,
  attendanceAmount: 50,
});
const welcome = () => ({
  kind: 'award',
  provenance: 'synthetic',
  policy: policy(),
  evidence: {
    kind: 'WELCOME',
    learnerId: 'learner-1',
    subjectClaimRef: 'subject-claim-1',
    firstVerifiedSignup: true,
  },
});
const attendance = () => ({
  kind: 'award',
  provenance: 'synthetic',
  policy: policy(),
  evidence: {
    kind: 'ATTENDANCE',
    learnerId: 'learner-1',
    enrollmentId: 'enroll-1',
    sessionId: 'session-1',
    paymentAllocationRef: 'allocation-1',
    verifiedPaidAttendance: true,
  },
});
const reverse = () => ({
  kind: 'reverse',
  provenance: 'synthetic',
  originalKey: 'attendance:enroll-1:session-1',
  approved: true,
  reason: 'confirmed-refund',
  paymentAllocationRef: 'allocation-1',
});
test('inactive by default and live/unknown provenance never executes', () => {
  for (const modify of [
    (x) => (x.policy = null),
    (x) => (x.policy.enabled = false),
    (x) => (x.policy.approvedForSimulation = false),
    (x) => (x.provenance = 'verified-live'),
    (x) => (x.provenance = 'unknown'),
    (x) => (x.policy.welcomeAmount = 21),
    (x) => (x.policy.attendanceAmount = 101),
    (x) => (x.policy.welcomeAmount = 0),
  ]) {
    const x = welcome();
    modify(x);
    assert.equal(apply(emptySyntheticLedger(), 0, x).result, 'rejected');
  }
});
test('welcome evidence once total, never per policy and never different subject for same learner', () => {
  let s = apply(emptySyntheticLedger(), 0, welcome()).state;
  let x = welcome();
  x.policy.version = 'v2';
  x.policy.welcomeAmount = 10;
  assert.equal(apply(s, 1, x).result, 'duplicate');
  x.evidence.subjectClaimRef = 'other-claim';
  assert.equal(apply(s, 1, x).result, 'rejected');
  x = welcome();
  x.evidence.learnerId = 'other-learner';
  assert.equal(apply(s, 1, x).result, 'rejected');
  assert.equal(syntheticLedgerTotal(s, 'learner-1'), 20);
});
test('attendance once per enrollment+session and payment reference conflicts reject', () => {
  let x = attendance();
  let s = apply(emptySyntheticLedger(), 0, x).state;
  x.policy.version = 'v2';
  assert.equal(apply(s, 1, x).result, 'duplicate');
  x.evidence.paymentAllocationRef = 'other';
  assert.equal(apply(s, 1, x).result, 'rejected');
  x = attendance();
  x.evidence.sessionId = 'session-2';
  s = apply(s, 1, x).state;
  assert.equal(syntheticLedgerTotal(s, 'learner-1'), 100);
});
test('optimistic synthetic race requires fresh snapshot; retry dedupes and no previous mutation', () => {
  const zero = emptySyntheticLedger();
  const c = attendance();
  const first = apply(zero, 0, c);
  assert.equal(apply(first.state, 0, c).result, 'retry');
  assert.equal(apply(first.state, 1, c).result, 'duplicate');
  assert.equal(zero.entries.length, 0);
  assert.ok(Object.isFrozen(first.state.entries));
  assert.ok(Object.isFrozen(first.state.entries[0]));
});
test('registration and attending eligibility must be verified; payment-only or link click never earns', () => {
  let x = welcome();
  x.evidence.firstVerifiedSignup = false;
  assert.equal(apply(emptySyntheticLedger(), 0, x).result, 'rejected');
  x = attendance();
  x.evidence.verifiedPaidAttendance = false;
  assert.equal(apply(emptySyntheticLedger(), 0, x).result, 'rejected');
});
test('refund reversal appends once, keeps original, rejects wrong payment and cannot reverse welcome by refund', () => {
  let s = apply(emptySyntheticLedger(), 0, welcome()).state;
  s = apply(s, 1, attendance()).state;
  const prior = s;
  let r = reverse();
  r.paymentAllocationRef = 'other';
  assert.equal(apply(s, 2, r).result, 'rejected');
  r = reverse();
  r.originalKey = 'welcome:subject-claim-1';
  assert.equal(apply(s, 2, r).result, 'rejected');
  r = reverse();
  s = apply(s, 2, r).state;
  assert.equal(syntheticLedgerTotal(s, 'learner-1'), 20);
  assert.equal(prior.entries.length, 2);
  assert.equal(s.entries.length, 3);
  assert.equal(apply(s, 3, r).result, 'duplicate');
  assert.equal(apply(s, 3, attendance()).result, 'duplicate');
});

test('same learner and session cannot mint again through a replacement enrollment, even after compensation', () => {
  const first = apply(emptySyntheticLedger(), 0, attendance()).state;
  const changed = attendance();
  changed.evidence.enrollmentId = 'replacement-enroll';
  assert.equal(apply(first, 1, changed).result, 'rejected');
  const compensated = apply(first, 1, reverse()).state;
  assert.equal(apply(compensated, 2, changed).result, 'rejected');
  assert.equal(syntheticLedgerTotal(compensated, 'learner-1'), 0);
  changed.evidence.learnerId = 'learner-2';
  assert.equal(apply(compensated, 2, changed).result, 'recorded');
});
