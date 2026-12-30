/** Pure source evidence validation; no provider call, stored identity data, or award. */
export type ZoomIdentity = { kind: 'registrant' | 'account'; id: string };
type Mapping = {
  identity: ZoomIdentity;
  learnerId: string;
  approved: boolean;
  verifiedAtMs: number;
};
type Row = {
  identity: ZoomIdentity | null;
  joinedAt: number;
  leftAt: number;
  admitted: boolean;
};
type Page = {
  requestCursor: string | null;
  nextCursor: string | null;
  meetingInstanceUuid: string;
  rows: readonly Row[];
};
type Input = {
  provenance: 'verified-live' | 'synthetic' | 'unknown';
  session: {
    meetingInstanceUuid: string;
    startsAt: number;
    endsAt: number;
    completed: boolean;
  };
  report: {
    meetingInstanceUuid: string;
    finalized: boolean;
    fetchedAtMs: number;
    pages: readonly Page[];
  };
  mappingsComplete: boolean;
  mappings: readonly Mapping[];
  learnerId: string;
  nowMs: number;
  maxAgeMs: number;
};
type Reason =
  | 'invalid-input'
  | 'unverified-source'
  | 'wrong-instance'
  | 'incomplete-report'
  | 'stale-evidence'
  | 'identity-review'
  | 'invalid-interval';
type Result =
  | { ready: false; reason: Reason }
  | {
      ready: true;
      report: {
        complete: true;
        rows: {
          meetingInstanceId: string;
          learnerId: string;
          joinedAt: number;
          leftAt: number;
        }[];
      };
    };
function id(value: string) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 512 &&
    value.trim() === value
  );
}
// Zoom meeting UUIDs are opaque instance identifiers, not necessarily RFC UUIDs.
function uuid(value: string) {
  return id(value) && !/^\d+$/.test(value);
}
function timestamp(value: number) {
  return Number.isSafeInteger(value) && value >= 0;
}
function identityKey(value: ZoomIdentity) {
  return (value.kind === 'registrant' || value.kind === 'account') &&
    id(value.id)
    ? `${value.kind}:${value.id}`
    : null;
}

export function assessZoomEvidence(input: Input): Result {
  const { session, report, learnerId, nowMs, maxAgeMs } = input;
  const reject = (reason: Reason): Result => ({ ready: false, reason });
  if (input.provenance !== 'verified-live') return reject('unverified-source');
  if (
    !id(learnerId) ||
    !uuid(session.meetingInstanceUuid) ||
    !timestamp(session.startsAt) ||
    !timestamp(session.endsAt) ||
    session.endsAt <= session.startsAt ||
    !timestamp(nowMs) ||
    !Number.isSafeInteger(maxAgeMs) ||
    maxAgeMs <= 0 ||
    !timestamp(report.fetchedAtMs)
  )
    return reject('invalid-input');
  if (
    session.completed !== true ||
    session.endsAt > nowMs ||
    report.finalized !== true ||
    !report.pages.length
  )
    return reject('incomplete-report');
  if (report.meetingInstanceUuid !== session.meetingInstanceUuid)
    return reject('wrong-instance');
  if (
    report.fetchedAtMs < session.endsAt ||
    report.fetchedAtMs > nowMs ||
    nowMs - report.fetchedAtMs > maxAgeMs
  )
    return reject('stale-evidence');
  // Require the explicit beginning, every cursor and the terminal page. A boolean alone is not proof of completeness.
  const cursors = new Set<string>();
  let expectedCursor: string | null = null;
  for (const [index, page] of report.pages.entries()) {
    if (page.meetingInstanceUuid !== session.meetingInstanceUuid)
      return reject('wrong-instance');
    if (
      page.requestCursor !== expectedCursor ||
      (page.requestCursor !== null &&
        (!id(page.requestCursor) || cursors.has(page.requestCursor)))
    )
      return reject('incomplete-report');
    if (page.requestCursor !== null) cursors.add(page.requestCursor);
    if (
      page.nextCursor !== null &&
      (!id(page.nextCursor) || cursors.has(page.nextCursor))
    )
      return reject('incomplete-report');
    if (page.nextCursor === null && index !== report.pages.length - 1)
      return reject('incomplete-report');
    expectedCursor = page.nextCursor;
  }
  if (expectedCursor !== null) return reject('incomplete-report');
  if (input.mappingsComplete !== true) return reject('identity-review');
  const mapping = new Map<string, string>();
  for (const item of input.mappings) {
    const key = identityKey(item.identity);
    if (
      !key ||
      !id(item.learnerId) ||
      item.approved !== true ||
      !timestamp(item.verifiedAtMs) ||
      item.verifiedAtMs > report.fetchedAtMs ||
      nowMs - item.verifiedAtMs > maxAgeMs ||
      (mapping.has(key) && mapping.get(key) !== item.learnerId)
    )
      return reject('identity-review');
    mapping.set(key, item.learnerId);
  }
  const intervals: { joinedAt: number; leftAt: number }[] = [];
  for (const page of report.pages)
    for (const row of page.rows) {
      if (row.admitted === false) continue; // waiting-room-only evidence is not attendance
      if (row.admitted !== true || !row.identity)
        return reject('identity-review');
      const key = identityKey(row.identity);
      // Unknown identities are reviewed, never inferred from names, emails or IP.
      if (!key || !mapping.has(key)) return reject('identity-review');
      if (
        !timestamp(row.joinedAt) ||
        !timestamp(row.leftAt) ||
        row.leftAt <= row.joinedAt ||
        row.leftAt > report.fetchedAtMs
      )
        return reject('invalid-interval');
      if (mapping.get(key) !== learnerId) continue;
      const joinedAt = Math.max(session.startsAt, row.joinedAt),
        leftAt = Math.min(session.endsAt, row.leftAt);
      if (leftAt > joinedAt) intervals.push({ joinedAt, leftAt });
    }
  intervals.sort((a, b) => a.joinedAt - b.joinedAt || a.leftAt - b.leftAt);
  const merged: typeof intervals = [];
  for (const row of intervals) {
    const prior = merged.at(-1);
    if (prior && row.joinedAt <= prior.leftAt)
      prior.leftAt = Math.max(prior.leftAt, row.leftAt);
    else merged.push({ ...row });
  }
  // Output is shaped for the existing attendance threshold evaluator.
  return {
    ready: true,
    report: {
      complete: true,
      rows: merged.map((row) => ({
        ...row,
        meetingInstanceId: session.meetingInstanceUuid,
        learnerId,
      })),
    },
  };
}
