/** Pure eligibility calculation; never grants rewards or reads providers.
 * All evidence must originate from a trusted server-side source, not a learner request.
 */
export const PROPOSED_ATTENDANCE_THRESHOLD_BPS = 7000;
type Interval = { joinedAt: number; leftAt: number };
type ReportRow = Interval & {
  meetingInstanceId: string;
  learnerId: string;
};
type AttendanceInput = {
  meetingInstanceId: string;
  learnerId: string;
  enrollmentId: string;
  session: { startsAt: number; endsAt: number; completed: boolean };
  report: { complete: boolean; rows: readonly ReportRow[] };
  allocation: {
    learnerId: string;
    enrollmentId: string;
    verifiedPaid: boolean;
    refundPendingOrConfirmed: boolean;
  };
  thresholdBps: number;
};
type Rejection =
  | 'invalid-input'
  | 'incomplete-report'
  | 'unpaid-or-refunded'
  | 'session-not-completed'
  | 'identity-unverified'
  | 'below-threshold';
type Assessment =
  | { eligible: true; attendedMs: number }
  | { eligible: false; reason: Rejection; attendedMs: number };

export function assessAttendance(input: AttendanceInput): Assessment {
  const { session, report, allocation, thresholdBps } = input;
  const reject = (reason: Rejection, attendedMs = 0): Assessment => ({
    eligible: false,
    reason,
    attendedMs,
  });
  const duration = session.endsAt - session.startsAt;
  if (
    !input.learnerId.trim() ||
    !input.enrollmentId.trim() ||
    !input.meetingInstanceId.trim() ||
    !Number.isSafeInteger(session.startsAt) ||
    !Number.isSafeInteger(session.endsAt) ||
    !Number.isSafeInteger(duration) ||
    duration <= 0 ||
    !Number.isInteger(thresholdBps) ||
    thresholdBps < 1 ||
    thresholdBps > 10000
  )
    return reject('invalid-input');
  if (session.completed !== true) return reject('session-not-completed');
  if (report.complete !== true) return reject('incomplete-report');
  if (
    allocation.verifiedPaid !== true ||
    allocation.refundPendingOrConfirmed !== false ||
    allocation.learnerId !== input.learnerId ||
    allocation.enrollmentId !== input.enrollmentId
  )
    return reject('unpaid-or-refunded');
  // Rows must already carry an immutable verified learner mapping, not a
  // Zoom display name or unverified email. Unknown identities do not qualify.
  const matching = report.rows.filter(
    (row) =>
      row.learnerId === input.learnerId &&
      row.meetingInstanceId === input.meetingInstanceId,
  );
  if (!matching.length) return reject('identity-unverified');
  if (
    matching.some(
      (row) =>
        !Number.isSafeInteger(row.joinedAt) ||
        !Number.isSafeInteger(row.leftAt) ||
        row.leftAt <= row.joinedAt,
    )
  )
    return reject('invalid-input');
  const intervals = matching
    .map((row) => ({
      joinedAt: Math.max(session.startsAt, row.joinedAt),
      leftAt: Math.min(session.endsAt, row.leftAt),
    }))
    .filter((row) => row.leftAt > row.joinedAt)
    .sort((a, b) => a.joinedAt - b.joinedAt);
  let attendedMs = 0;
  let end = session.startsAt;
  for (const interval of intervals) {
    attendedMs += Math.max(
      0,
      interval.leftAt - Math.max(end, interval.joinedAt),
    );
    end = Math.max(end, interval.leftAt);
  }
  return BigInt(attendedMs) * 10000n >= BigInt(duration) * BigInt(thresholdBps)
    ? { eligible: true, attendedMs }
    : reject('below-threshold', attendedMs);
}
