import test from 'node:test';
import assert from 'node:assert/strict';
import { assessZoomEvidence } from './luminol-zoom-evidence.ts';
const instance = 'uuid/instance-1';
const identity = { kind: 'registrant', id: 'reg-1' };
const row = (joinedAt = 90, leftAt = 500) => ({
  identity: { ...identity },
  joinedAt,
  leftAt,
  admitted: true,
});
const input = () => ({
  provenance: 'verified-live',
  session: {
    meetingInstanceUuid: instance,
    startsAt: 100,
    endsAt: 1000,
    completed: true,
  },
  report: {
    meetingInstanceUuid: instance,
    finalized: true,
    fetchedAtMs: 1100,
    pages: [
      {
        requestCursor: null,
        nextCursor: 'cursor-1',
        meetingInstanceUuid: instance,
        rows: [row()],
      },
      {
        requestCursor: 'cursor-1',
        nextCursor: null,
        meetingInstanceUuid: instance,
        rows: [row(400, 1100), row()],
      },
    ],
  },
  mappingsComplete: true,
  mappings: [
    {
      identity: { ...identity },
      learnerId: 'learner-1',
      approved: true,
      verifiedAtMs: 1100,
    },
  ],
  learnerId: 'learner-1',
  nowMs: 1200,
  maxAgeMs: 300,
});
test('exact instance, all pages, clip and union overlapping duplicate connections', () =>
  assert.deepEqual(assessZoomEvidence(input()), {
    ready: true,
    report: {
      complete: true,
      rows: [
        {
          joinedAt: 100,
          leftAt: 1000,
          meetingInstanceId: instance,
          learnerId: 'learner-1',
        },
      ],
    },
  }));
test('synthetic source or recurring numeric meeting ID cannot produce verified evidence', () => {
  for (const modify of [
    (x) => (x.provenance = 'synthetic'),
    (x) => (x.provenance = 'unknown'),
    (x) => (x.session.meetingInstanceUuid = '123456789'),
  ]) {
    const x = input();
    modify(x);
    assert.equal(assessZoomEvidence(x).ready, false);
  }
});
test('wrong occurrence or incomplete pagination including repeated cursor fails closed', () => {
  for (const modify of [
    (x) => (x.report.meetingInstanceUuid = 'other'),
    (x) => (x.report.pages[1].meetingInstanceUuid = 'other'),
    (x) => x.report.pages.pop(),
    (x) => (x.report.pages[1].requestCursor = 'other'),
    (x) => (x.report.pages[1].nextCursor = 'cursor-1'),
    (x) => (x.report.finalized = false),
    (x) => (x.session.completed = false),
    (x) => (x.report.pages[0].requestCursor = 'start'),
  ]) {
    const x = input();
    modify(x);
    assert.equal(assessZoomEvidence(x).ready, false);
  }
});
test('stale reports and mapping, future verification, missing or conflicting identity require review', () => {
  for (const modify of [
    (x) => (x.report.fetchedAtMs = 900),
    (x) => (x.report.fetchedAtMs = 1201),
    (x) => (x.mappings[0].verifiedAtMs = 800),
    (x) => (x.mappings[0].verifiedAtMs = 1101),
    (x) => (x.mappingsComplete = false),
    (x) => (x.mappings[0].approved = false),
    (x) => (x.report.pages[0].rows[0].identity = null),
    (x) =>
      (x.report.pages[0].rows[0].identity = { kind: 'account', id: 'reg-1' }),
    (x) => x.mappings.push({ ...x.mappings[0], learnerId: 'other' }),
  ]) {
    const x = input();
    modify(x);
    assert.equal(assessZoomEvidence(x).ready, false);
  }
});
test('waiting-room-only rows never contribute and absent matched learner has no intervals', () => {
  const x = input();
  x.report.pages = [
    {
      requestCursor: null,
      nextCursor: null,
      meetingInstanceUuid: instance,
      rows: [{ identity: null, joinedAt: 100, leftAt: 1000, admitted: false }],
    },
  ];
  assert.deepEqual(assessZoomEvidence(x), {
    ready: true,
    report: { complete: true, rows: [] },
  });
});
test('invalid interval and matching other learner cannot inflate result', () => {
  const x = input();
  x.report.pages[0].rows[0].leftAt = 1;
  assert.equal(assessZoomEvidence(x).reason, 'invalid-interval');
  const y = input();
  y.mappings[0].learnerId = 'other';
  assert.deepEqual(assessZoomEvidence(y), {
    ready: true,
    report: { complete: true, rows: [] },
  });
});
