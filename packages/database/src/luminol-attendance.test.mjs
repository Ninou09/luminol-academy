import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessAttendance,
  PROPOSED_ATTENDANCE_THRESHOLD_BPS,
} from './luminol-attendance.ts';
const row = (joinedAt, leftAt) => ({
  joinedAt,
  leftAt,
  learnerId: 'learner-1',
  meetingInstanceId: 'meeting-instance-1',
});
const input = () => ({
  learnerId: 'learner-1',
  enrollmentId: 'enrollment-1',
  meetingInstanceId: 'meeting-instance-1',
  session: { startsAt: 100, endsAt: 1100, completed: true },
  allocation: {
    learnerId: 'learner-1',
    enrollmentId: 'enrollment-1',
    verifiedPaid: true,
    refundPendingOrConfirmed: false,
  },
  report: { complete: true, rows: [row(0, 500), row(400, 800), row(400, 800)] },
  thresholdBps: PROPOSED_ATTENDANCE_THRESHOLD_BPS,
});
test('clips and unions reconnects and duplicates at exact threshold', () => {
  assert.deepEqual(assessAttendance(input()), {
    eligible: true,
    attendedMs: 700,
  });
});
test('payment alone, click/no rows, wrong meeting and wrong learner never qualify', () => {
  for (const rows of [
    [],
    [{ ...row(100, 1100), meetingInstanceId: 'another-instance' }],
    [{ ...row(100, 1100), learnerId: 'another-learner' }],
  ]) {
    const x = input();
    x.report.rows = rows;
    assert.equal(assessAttendance(x).eligible, false);
  }
});
test('unpaid, refunded and unrelated enrollment reject even a full attendance', () => {
  for (const delta of [
    { verifiedPaid: false },
    { refundPendingOrConfirmed: true },
    { enrollmentId: 'another-course' },
    { learnerId: 'another-learner' },
  ]) {
    const x = input();
    x.allocation = { ...x.allocation, ...delta };
    assert.equal(assessAttendance(x).eligible, false);
  }
});
test('incomplete report, unfinished session and invalid thresholds reject', () => {
  const x = input();
  x.report.complete = false;
  assert.equal(assessAttendance(x).eligible, false);
  const y = input();
  y.session.completed = false;
  assert.equal(assessAttendance(y).eligible, false);
  for (const thresholdBps of [0, -1, 10001, 50.5, NaN])
    assert.equal(
      assessAttendance({ ...input(), thresholdBps }).eligible,
      false,
    );
});
test('invalid intervals fail closed; shorter and nonoverlapping connections counted once', () => {
  const x = input();
  x.report.rows = [row(100, 400), row(500, 700), row(100, 400)];
  assert.deepEqual(assessAttendance(x), {
    eligible: false,
    reason: 'below-threshold',
    attendedMs: 500,
  });
  x.report.rows = [row(100, 900), row(200, 100)];
  assert.equal(assessAttendance(x).eligible, false);
});

test('paid and completed evidence must be explicit, including a confirmed absence of refunds', () => {
  for (const change of [
    (x) => delete x.allocation.refundPendingOrConfirmed,
    (x) => (x.allocation.refundPendingOrConfirmed = null),
    (x) => (x.allocation.refundPendingOrConfirmed = 0),
    (x) => (x.allocation.verifiedPaid = 'true'),
    (x) => (x.session.completed = 'false'),
    (x) => (x.report.complete = 1),
  ]) {
    const x = input();
    change(x);
    assert.equal(assessAttendance(x).eligible, false);
  }
  assert.equal(assessAttendance(input()).eligible, true);
});
