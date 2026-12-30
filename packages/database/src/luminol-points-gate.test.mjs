import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLearnerPointsBalance,
  awardLuminolPoints,
  reserveLuminolPointsReward,
  compensateLuminolPointsEntry,
} from './luminol-points.ts';

test('runtime flag false makes no schema or database requests', async () => {
  let calls = 0;
  const client = {
    $queryRaw() {
      calls++;
      throw Error('must not query');
    },
  };
  assert.equal(await getLearnerPointsBalance(client, 'student-a', {}), null);
  await assert.rejects(
    awardLuminolPoints(
      client,
      { actorUserId: 'operator', enrollmentId: 'e', paymentIntentId: 'p' },
      {},
    ),
    /disabled/,
  );
  await assert.rejects(
    reserveLuminolPointsReward(
      client,
      {
        actorUserId: 'operator',
        studentUserId: 'student-a',
        rewardId: 'r',
        requestId: 'request-1',
      },
      {},
    ),
    /disabled/,
  );
  await assert.rejects(
    compensateLuminolPointsEntry(
      client,
      { actorUserId: 'operator', originalOperationKey: 'earn:p' },
      {},
    ),
    /disabled/,
  );
  assert.equal(calls, 0);
});
test('unmigrated preview returns unavailable, not a fictional zero', async () => {
  let calls = 0;
  const absent = {
    $queryRaw() {
      calls++;
      return [{ ready: false }];
    },
  };
  assert.equal(
    await getLearnerPointsBalance(absent, 'student-a', {
      LUMINOL_POINTS_ENABLED: '1',
    }),
    null,
  );
  assert.equal(calls, 1);
  for (const error of [
    { code: 'P2010', meta: { code: '42883' } },
    { code: 'P2021' },
  ]) {
    const client = {
      $queryRaw() {
        throw error;
      },
    };
    assert.equal(
      await getLearnerPointsBalance(client, 'student-a', {
        LUMINOL_POINTS_ENABLED: '1',
      }),
      null,
    );
  }
  await assert.rejects(
    getLearnerPointsBalance(
      {
        $queryRaw() {
          throw Error('other failure');
        },
      },
      'student-a',
      { LUMINOL_POINTS_ENABLED: '1' },
    ),
    /other failure/,
  );
});
test('enabled balance query is parameterized and scoped to the passed student id', async () => {
  const client = {
    $queryRaw(strings, id) {
      if (strings.join('').includes('to_regprocedure'))
        return [{ ready: true }];
      assert.match(strings.join('?'), /luminol_points_balance\(/);
      assert.equal(id, 'student-a');
      return [{ availablePoints: 16, reviewRequired: false }];
    },
  };
  assert.deepEqual(
    await getLearnerPointsBalance(client, 'student-a', {
      LUMINOL_POINTS_ENABLED: '1',
    }),
    { availablePoints: 16, reviewRequired: false },
  );
});

test('even with feature enabled, payment-only awards never query the database', async () => {
  await assert.rejects(
    awardLuminolPoints(
      {
        $queryRaw() {
          throw Error('unexpected DB request');
        },
      },
      { actorUserId: 'operator', enrollmentId: 'e', paymentIntentId: 'p' },
      { LUMINOL_POINTS_ENABLED: '1' },
    ),
    /verified attendance required/,
  );
});
