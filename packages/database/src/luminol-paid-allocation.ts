/** Pure assessment for future verified enrollment payment mapping. No access grants,
 * provider calls, database reads or writes. Inputs must use trusted server evidence. */
export type EnrollmentBinding = {
  learnerId: string;
  courseId: string;
  cohortId: string;
  enrollmentId: string;
};
type Provenance = 'verified-live' | 'synthetic' | 'unknown';

type Allocation = {
  provenance: Provenance;
  tuitionObligationReference: string;
  termsVersion: string;
  allocationId: string;
  paymentReference: string;
  binding: EnrollmentBinding;
  verified: boolean;
  currency: string;
  allocatedMinor: number;
  settlement: {
    settlementReference: string;
    receiptReference: string;
    learnerId: string;
    currency: string;
    amountMinor: number;
    confirmedAtMs: number;
    status: 'confirmed' | 'pending' | 'failed';
    refund: 'none' | 'pending' | 'partial' | 'full' | 'unknown';
    dispute: 'none' | 'pending' | 'confirmed' | 'unknown';
    financialStatusVerifiedAtMs: number;
  };
};
type Input = {
  binding: EnrollmentBinding;
  provenance: Provenance;
  financialStatusMaxAgeMs: number;
  pricing: {
    kind: 'paid' | 'free' | 'legacy' | 'unknown';
    verified: boolean;
    provenance: Provenance;
    tuitionObligationReference: string;
    termsVersion: string;
    approvedBinding: EnrollmentBinding;
    requiredMinor: number;
    currency: string;
  };
  historicalAccess: {
    status: 'ACTIVE' | 'COMPLETED' | 'PENDING' | 'CANCELLED';
    verified: boolean;
    provenance: Provenance;
    mappedBinding: EnrollmentBinding;
    coursePublished: boolean;
    cohortMembershipVerified: boolean;
    expiresAtMs: number | null;
  };
  // Complete trusted allocation records (including those for other enrollments)
  // for every represented payment; incomplete allocation coverage fails closed.
  allocationRecordsComplete: boolean;
  allocations: readonly Allocation[];
  nowMs: number;
};
type Reason =
  | 'invalid-input'
  | 'unverified-pricing'
  | 'inactive-enrollment'
  | 'missing-evidence'
  | 'conflicting-evidence'
  | 'refund-review'
  | 'partial-payment'
  | 'unconfirmed-payment'
  | 'legacy-review'
  | 'unverified-provenance'
  | 'stale-financial-status'
  | 'dispute-review';
type Result =
  | { kind: 'verified-paid'; eligible: true; attendancePaymentEligible: true }
  | { kind: 'verified-free'; eligible: true; attendancePaymentEligible: false }
  | {
      kind: 'review';
      eligible: false;
      attendancePaymentEligible: false;
      reason: Reason;
    };

const bindingKeys = [
  'learnerId',
  'courseId',
  'cohortId',
  'enrollmentId',
] as const;
const sameBinding = (a: EnrollmentBinding, b: EnrollmentBinding) =>
  bindingKeys.every((key) => a[key] === b[key]);
const validBinding = (binding: EnrollmentBinding) =>
  bindingKeys.every((key) => validId(binding[key]));
function validId(id: string) {
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    id.length <= 256 &&
    id.trim() === id
  );
}
const validAmount = (value: number) =>
  Number.isSafeInteger(value) && value >= 0;

export function assessPaidAllocation(input: Input): Result {
  const { binding, pricing, historicalAccess, nowMs } = input;
  const reject = (reason: Reason): Result => ({
    kind: 'review',
    eligible: false,
    attendancePaymentEligible: false,
    reason,
  });
  if (
    !validBinding(binding) ||
    !Number.isSafeInteger(nowMs) ||
    nowMs < 0 ||
    !validAmount(pricing.requiredMinor) ||
    !/^[A-Z]{3}$/.test(pricing.currency)
  )
    return reject('invalid-input');
  if (
    input.provenance !== 'verified-live' ||
    pricing.provenance !== 'verified-live' ||
    historicalAccess.provenance !== 'verified-live'
  )
    return reject('unverified-provenance');
  if (
    !Number.isSafeInteger(input.financialStatusMaxAgeMs) ||
    input.financialStatusMaxAgeMs <= 0 ||
    input.financialStatusMaxAgeMs > 300_000
  )
    return reject('invalid-input');
  if (
    pricing.verified !== true ||
    !validId(pricing.tuitionObligationReference) ||
    !validId(pricing.termsVersion) ||
    !validBinding(pricing.approvedBinding) ||
    !sameBinding(pricing.approvedBinding, binding)
  )
    return reject('unverified-pricing');
  if (
    historicalAccess.verified !== true ||
    !validBinding(historicalAccess.mappedBinding) ||
    !sameBinding(historicalAccess.mappedBinding, binding) ||
    historicalAccess.coursePublished !== true ||
    historicalAccess.cohortMembershipVerified !== true ||
    !['ACTIVE', 'COMPLETED'].includes(historicalAccess.status) ||
    (historicalAccess.expiresAtMs !== null &&
      (!Number.isSafeInteger(historicalAccess.expiresAtMs) ||
        historicalAccess.expiresAtMs <= nowMs))
  )
    return reject('inactive-enrollment');
  if (pricing.kind === 'legacy' || pricing.kind === 'unknown')
    return reject('legacy-review');
  if (pricing.kind === 'free') {
    if (
      pricing.requiredMinor !== 0 ||
      input.allocations.some((row) => sameBinding(row.binding, binding))
    )
      return reject('conflicting-evidence');
    return {
      kind: 'verified-free',
      eligible: true,
      attendancePaymentEligible: false,
    };
  }
  if (pricing.kind !== 'paid' || !pricing.requiredMinor)
    return reject('conflicting-evidence');
  if (
    input.allocationRecordsComplete !== true ||
    !input.allocations.some((row) => sameBinding(row.binding, binding))
  )
    return reject('missing-evidence');
  const seen = new Map<string, Allocation>();
  const payments = new Map<
    string,
    { settlement: Allocation['settlement']; allocated: bigint }
  >();
  const proofReferences = new Map<
    string,
    { paymentReference: string; kind: 'payment' | 'settlement' | 'receipt' }
  >();
  let confirmed = 0n;
  for (const row of input.allocations) {
    const { settlement } = row;
    if (
      row.provenance !== 'verified-live' ||
      !validId(row.tuitionObligationReference) ||
      !validId(row.termsVersion) ||
      !validId(row.allocationId) ||
      !validId(row.paymentReference) ||
      !validBinding(row.binding) ||
      row.verified !== true ||
      !validId(settlement.settlementReference) ||
      !validId(settlement.receiptReference) ||
      settlement.learnerId !== row.binding.learnerId ||
      row.currency !== settlement.currency ||
      !/^[A-Z]{3}$/.test(row.currency) ||
      !validAmount(row.allocatedMinor) ||
      !row.allocatedMinor ||
      !validAmount(settlement.amountMinor) ||
      !settlement.amountMinor ||
      !Number.isSafeInteger(settlement.confirmedAtMs) ||
      settlement.confirmedAtMs < 0 ||
      settlement.confirmedAtMs > nowMs
    )
      return reject('conflicting-evidence');
    const matches = sameBinding(row.binding, binding);
    // Do not infer this course's allocation from other enrollments or currencies.
    if (
      matches &&
      (row.currency !== pricing.currency ||
        row.tuitionObligationReference !== pricing.tuitionObligationReference ||
        row.termsVersion !== pricing.termsVersion)
    )
      return reject('conflicting-evidence');
    const previous = seen.get(row.allocationId);
    if (previous) {
      if (
        !sameBinding(previous.binding, row.binding) ||
        previous.paymentReference !== row.paymentReference ||
        previous.tuitionObligationReference !==
          row.tuitionObligationReference ||
        previous.termsVersion !== row.termsVersion ||
        previous.currency !== row.currency ||
        previous.allocatedMinor !== row.allocatedMinor ||
        !sameSettlement(previous.settlement, settlement)
      )
        return reject('conflicting-evidence');
      continue; // identical replay contributes nothing twice
    }
    seen.set(row.allocationId, row);
    const existing = payments.get(row.paymentReference);
    if (existing && !sameSettlement(existing.settlement, settlement))
      return reject('conflicting-evidence');
    // Provider adapters must namespace proof references by authority and role.
    // Distinct roles must never reuse the same normalized proof identity.
    for (const [kind, reference] of [
      ['payment', row.paymentReference],
      ['settlement', settlement.settlementReference],
      ['receipt', settlement.receiptReference],
    ] as const) {
      const previousProof = proofReferences.get(reference);
      if (
        previousProof &&
        (previousProof.paymentReference !== row.paymentReference ||
          previousProof.kind !== kind)
      )
        return reject('conflicting-evidence');
      proofReferences.set(reference, {
        paymentReference: row.paymentReference,
        kind,
      });
    }
    const allocated = (existing?.allocated ?? 0n) + BigInt(row.allocatedMinor);
    if (allocated > BigInt(settlement.amountMinor))
      return reject('conflicting-evidence');
    payments.set(row.paymentReference, { settlement, allocated });
    if (matches) {
      if (
        !Number.isSafeInteger(settlement.financialStatusVerifiedAtMs) ||
        settlement.financialStatusVerifiedAtMs < settlement.confirmedAtMs ||
        settlement.financialStatusVerifiedAtMs > nowMs ||
        nowMs - settlement.financialStatusVerifiedAtMs >
          input.financialStatusMaxAgeMs
      )
        return reject('stale-financial-status');
      if (settlement.refund !== 'none') return reject('refund-review');
      if (settlement.dispute !== 'none') return reject('dispute-review');
      if (settlement.status !== 'confirmed')
        return reject('unconfirmed-payment');
      confirmed += BigInt(row.allocatedMinor);
    }
  }
  if (confirmed < BigInt(pricing.requiredMinor))
    return reject('partial-payment');
  if (confirmed > BigInt(pricing.requiredMinor))
    return reject('conflicting-evidence');
  return {
    kind: 'verified-paid',
    eligible: true,
    attendancePaymentEligible: true,
  };
}
function sameSettlement(
  a: Allocation['settlement'],
  b: Allocation['settlement'],
) {
  return (
    a.settlementReference === b.settlementReference &&
    a.receiptReference === b.receiptReference &&
    a.learnerId === b.learnerId &&
    a.currency === b.currency &&
    a.amountMinor === b.amountMinor &&
    a.confirmedAtMs === b.confirmedAtMs &&
    a.status === b.status &&
    a.refund === b.refund &&
    a.dispute === b.dispute &&
    a.financialStatusVerifiedAtMs === b.financialStatusVerifiedAtMs
  );
}
