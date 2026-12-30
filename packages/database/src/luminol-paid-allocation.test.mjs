import test from 'node:test';
import assert from 'node:assert/strict';
import { assessPaidAllocation } from './luminol-paid-allocation.ts';
const binding = {
  learnerId: 'learner-1',
  courseId: 'course-1',
  cohortId: 'cohort-1',
  enrollmentId: 'enrollment-1',
};
const row = (id = 'a1', amount = 100) => ({
  provenance: 'verified-live',
  tuitionObligationReference: 'crm-tuition-1',
  termsVersion: 'terms-v1',
  allocationId: id,
  paymentReference: 'payment-' + id,
  binding: { ...binding },
  verified: true,
  currency: 'DZD',
  allocatedMinor: amount,
  settlement: {
    settlementReference: 'settlement-' + id,
    receiptReference: 'receipt-' + id,
    learnerId: 'learner-1',
    currency: 'DZD',
    amountMinor: amount,
    confirmedAtMs: 10,
    status: 'confirmed',
    refund: 'none',
    dispute: 'none',
    financialStatusVerifiedAtMs: 1000,
  },
});
const input = () => ({
  binding: { ...binding },
  provenance: 'verified-live',
  financialStatusMaxAgeMs: 100,
  pricing: {
    kind: 'paid',
    verified: true,
    provenance: 'verified-live',
    tuitionObligationReference: 'crm-tuition-1',
    termsVersion: 'terms-v1',
    approvedBinding: { ...binding },
    requiredMinor: 100,
    currency: 'DZD',
  },
  historicalAccess: {
    status: 'ACTIVE',
    verified: true,
    provenance: 'verified-live',
    mappedBinding: { ...binding },
    coursePublished: true,
    cohortMembershipVerified: true,
    expiresAtMs: null,
  },
  allocationRecordsComplete: true,
  allocations: [row()],
  nowMs: 1000,
});
test('exact fully paid allocation passes without issuing a grant', () =>
  assert.deepEqual(assessPaidAllocation(input()), {
    kind: 'verified-paid',
    eligible: true,
    attendancePaymentEligible: true,
  }));
test('partial payments combine only once; replay cannot inflate', () => {
  let x = input();
  x.allocations = [row('a', 50), row('a', 50)];
  assert.equal(assessPaidAllocation(x).reason, 'partial-payment');
  x.allocations.push(row('b', 50));
  assert.equal(assessPaidAllocation(x).eligible, true);
});
test('duplicate conflicts, reused receipt, over-allocation and unrelated currency reject', () => {
  for (const modify of [
    (x) => x.allocations.push({ ...row(), allocatedMinor: 99 }),
    (x) =>
      x.allocations.push({
        ...row('a2'),
        settlement: {
          ...row('a2').settlement,
          receiptReference: row().settlement.receiptReference,
        },
      }),
    (x) => x.allocations.push({ ...row(), allocationId: 'a2' }),
    (x) => {
      x.allocations[0].currency = 'USD';
      x.allocations[0].settlement.currency = 'USD';
    },
    (x) => {
      x.allocations[0].settlement.amountMinor = 99;
    },
  ]) {
    const x = input();
    modify(x);
    assert.equal(assessPaidAllocation(x).reason, 'conflicting-evidence');
  }
});
test('wrong exact binding does not establish paid entitlement', () => {
  for (const key of Object.keys(binding)) {
    const x = input();
    x.allocations[0].binding[key] = 'other';
    assert.equal(assessPaidAllocation(x).eligible, false);
  }
});
test('remote or local refund uncertainty and unconfirmed payments fail closed', () => {
  for (const refund of ['pending', 'partial', 'full', 'unknown']) {
    let x = input();
    x.allocations[0].settlement.refund = refund;
    assert.equal(assessPaidAllocation(x).reason, 'refund-review');
  }
  const x = input();
  x.allocations[0].settlement.status = 'pending';
  assert.equal(assessPaidAllocation(x).reason, 'unconfirmed-payment');
});
test('complete evidence and historical access independently required', () => {
  for (const change of [
    { status: 'PENDING' },
    { status: 'CANCELLED' },
    { verified: false },
    { coursePublished: false },
    { cohortMembershipVerified: false },
    { expiresAtMs: 1000 },
  ]) {
    let x = input();
    x.historicalAccess = { ...x.historicalAccess, ...change };
    assert.equal(assessPaidAllocation(x).reason, 'inactive-enrollment');
  }
  let x = input();
  x.allocationRecordsComplete = false;
  assert.equal(assessPaidAllocation(x).reason, 'missing-evidence');
});
test('free access cannot earn paid attendance Coins; legacy not auto-converted', () => {
  let x = input();
  x.pricing.kind = 'free';
  x.pricing.requiredMinor = 0;
  x.allocations = [];
  assert.deepEqual(assessPaidAllocation(x), {
    kind: 'verified-free',
    eligible: true,
    attendancePaymentEligible: false,
  });
  x.allocations = [row()];
  assert.equal(assessPaidAllocation(x).reason, 'conflicting-evidence');
  for (const kind of ['legacy', 'unknown']) {
    let x = input();
    x.pricing.kind = kind;
    assert.equal(assessPaidAllocation(x).reason, 'legacy-review');
  }
});

test('synthetic or unknown provenance cannot authorize any access or attendance prerequisite', () => {
  for (const modify of [
    (x) => (x.provenance = 'synthetic'),
    (x) => (x.pricing.provenance = 'unknown'),
    (x) => (x.historicalAccess.provenance = 'synthetic'),
    (x) => (x.allocations[0].provenance = 'synthetic'),
  ]) {
    const x = input();
    modify(x);
    assert.equal(assessPaidAllocation(x).eligible, false);
  }
  const x = input();
  x.pricing.kind = 'free';
  x.pricing.requiredMinor = 0;
  x.allocations = [];
  x.provenance = 'synthetic';
  assert.equal(assessPaidAllocation(x).eligible, false);
});
test('obligation, terms and approved mapped enrollment cannot be substituted', () => {
  for (const modify of [
    (x) => (x.allocations[0].tuitionObligationReference = 'other'),
    (x) => (x.allocations[0].termsVersion = 'v2'),
    (x) => (x.pricing.approvedBinding.courseId = 'other'),
    (x) => (x.historicalAccess.mappedBinding.cohortId = 'other'),
  ]) {
    const x = input();
    modify(x);
    assert.equal(assessPaidAllocation(x).eligible, false);
  }
});
test('stale, invalid or future financial status and disputes require review', () => {
  for (const when of [899, 1001, NaN]) {
    let x = input();
    x.allocations[0].settlement.financialStatusVerifiedAtMs = when;
    assert.equal(assessPaidAllocation(x).reason, 'stale-financial-status');
  }
  for (const dispute of ['pending', 'confirmed', 'unknown']) {
    let x = input();
    x.allocations[0].settlement.dispute = dispute;
    assert.equal(assessPaidAllocation(x).reason, 'dispute-review');
  }
});

test('proof references are unique across payment, settlement and receipt roles', () => {
  for (const mutate of [
    (first, second) =>
      (second.settlement.receiptReference =
        first.settlement.settlementReference),
    (first, second) =>
      (second.settlement.settlementReference = first.paymentReference),
    (first, second) =>
      (second.paymentReference = first.settlement.receiptReference),
    (first) =>
      (first.settlement.receiptReference =
        first.settlement.settlementReference),
    (first) => (first.settlement.settlementReference = first.paymentReference),
  ]) {
    const x = input();
    x.allocations = [row('a', 50), row('b', 50)];
    mutate(...x.allocations);
    assert.equal(assessPaidAllocation(x).reason, 'conflicting-evidence');
  }
});
test('distinct allocations of one settlement retain the same proof identity', () => {
  const x = input();
  const first = row('a', 50);
  first.settlement.amountMinor = 100;
  const second = { ...first, allocationId: 'b' };
  x.allocations = [first, second];
  assert.equal(assessPaidAllocation(x).eligible, true);
});
