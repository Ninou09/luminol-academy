// Run ONLY on a disposable migrated local PostgreSQL database.
// Node's built-in assertions avoid adding a runtime dependency.
import assert from 'node:assert/strict';
import { pathToFileURL, URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';

export async function runPointsContract(db) {
  const q = (sql, params = []) => db.query(sql, params);
  const scalar = async (sql, params = []) =>
    Object.values((await q(sql, params)).rows[0])[0];
  const check = (label) => console.log('PASS', label);
  const prefix = 'points-contract';
  assert.equal(
    Number(await scalar('SELECT count(*) FROM "LuminolPointsPolicy"')),
    0,
  );
  assert.equal(
    Number(await scalar('SELECT count(*) FROM "LuminolPointsEntry"')),
    0,
  );
  for (const id of ['operator', 'student-a', 'student-b']) {
    await q(
      'INSERT INTO "User" (id,"clerkId",email,"updatedAt") VALUES ($1,$2,$3,now())',
      [id, 'clerk-' + id, id + '@example.test'],
    );
    const role = id === 'operator' ? 'admin' : 'student';
    await q(
      'INSERT INTO "UserRole" ("userId","roleId") SELECT $1,id FROM "Role" WHERE key=$2',
      [id, role],
    );
    assert.equal(
      Number(
        await scalar('SELECT count(*) FROM "UserRole" WHERE "userId"=$1', [id]),
      ),
      1,
    );
  }
  for (const id of ['course-a', 'course-b', 'course-c']) {
    await q(
      'INSERT INTO "Course" (id,"sanityId",slug,title,"updatedAt") VALUES ($1,$2,$1,$1,now())',
      [id, 'sanity-' + id],
    );
  }
  for (const [id, user, course] of [
    ['enroll-a', 'student-a', 'course-a'],
    ['enroll-another', 'student-a', 'course-b'],
    ['enroll-b', 'student-b', 'course-c'],
  ]) {
    await q(
      'INSERT INTO "Enrollment" (id,"userId","courseId",status) VALUES ($1,$2,$3,\'ACTIVE\')',
      [id, user, course],
    );
  }
  async function payment(
    id,
    user,
    {
      receipt = true,
      status = 'SUCCEEDED',
      invoiceStatus = 'PAID',
      amount = 100000,
    } = {},
  ) {
    const invoice = 'invoice-' + id;
    await q(
      'INSERT INTO "Invoice" (id,number,"customerId",status,currency,"subtotalMinor","taxMinor","totalMinor","updatedAt") VALUES ($1,$1,$2,$3,\'DZD\',$4,0,$4,now())',
      [invoice, user, invoiceStatus, amount],
    );
    await q(
      'INSERT INTO "PaymentIntent" (id,"invoiceId","customerId","amountMinor",currency,status,provider,"providerReference","idempotencyKey","updatedAt") VALUES ($1,$2,$3,$4,\'DZD\',$5,\'synthetic\',$1,$1,now())',
      [id, invoice, user, amount, status],
    );
    await q(
      'INSERT INTO "PaymentTransaction" (id,"paymentIntentId",type,status,"amountMinor",currency,"providerReference","idempotencyKey") VALUES ($1,$2,\'CHARGE\',\'SUCCEEDED\',$3,\'DZD\',$1,$1)',
      ['charge-' + id, id, amount],
    );
    if (receipt)
      await q(
        'INSERT INTO "Receipt" (id,"receiptNumber","invoiceId","paymentIntentId","customerId",currency,"subtotalMinor","discountMinor","taxMinor","totalMinor") VALUES ($1,$1,$2,$3,$4,\'DZD\',$5,0,0,$5)',
        ['receipt-' + id, invoice, id, user, amount],
      );
  }
  async function refund(id) {
    await q(
      'INSERT INTO "Refund" (id,"paymentIntentId","amountMinor",currency,status,"idempotencyKey","updatedAt") VALUES ($1,$2,1000,\'DZD\',\'SUCCEEDED\',$1,now())',
      ['refund-' + id, id],
    );
    await q(
      'UPDATE "PaymentIntent" SET status=\'PARTIALLY_REFUNDED\' WHERE id=$1',
      [id],
    );
  }
  const award = (actor, enrollment, payment) =>
    scalar('SELECT luminol_points_award($1,$2,$3)', [
      actor,
      enrollment,
      payment,
    ]);
  const reserve = (actor, user, reward, request) =>
    scalar('SELECT luminol_points_reserve($1,$2,$3,$4)', [
      actor,
      user,
      reward,
      request,
    ]);
  const compensate = (actor, original) =>
    scalar('SELECT luminol_points_compensate($1,$2)', [actor, original]);
  const balance = async (user) =>
    (await q('SELECT * FROM luminol_points_balance($1)', [user])).rows[0] ??
    null;
  const count = async () =>
    Number(await scalar('SELECT count(*) FROM "LuminolPointsEntry"'));
  await payment('p-a', 'student-a');
  await payment('p-b', 'student-b');
  await payment('p-missing', 'student-a', { receipt: false });
  await payment('p-unpaid', 'student-a', { invoiceStatus: 'OPEN' });
  assert.equal(await balance('student-a'), null);
  // The legacy contract remains runnable on an explicitly pre-cutover local DB.
  // Latest migrated databases must never mint coins from payment alone.
  const attendanceOnly = (
    await scalar(
      "SELECT pg_get_functiondef('public.luminol_points_earn_amount(text,text,text,text)'::regprocedure)",
    )
  ).includes('verified attendance required');
  await assert.rejects(award('operator', 'enroll-a', 'p-a'), /disabled/);
  await assert.rejects(
    q(
      'INSERT INTO "LuminolPointsPolicy" (id,currency,"earningBlockMinor","pointsPerBlock","maxPointsPerPayment","eligibleFrom","refundMode","createdByUserId") VALUES ($1,\'DZD\',10000,2,20,now()-interval \'1 day\',\'REVERSE_ALL_ON_ANY_REFUND\',$2)',
      [prefix, 'student-a'],
    ),
    /not authorized/,
  );
  check('disabled with no policy; learner cannot configure');
  await q(
    'INSERT INTO "LuminolPointsPolicy" (id,currency,"earningBlockMinor","pointsPerBlock","maxPointsPerPayment","eligibleFrom","refundMode","createdByUserId") VALUES ($1,\'DZD\',10000,2,20,now()-interval \'1 day\',\'REVERSE_ALL_ON_ANY_REFUND\',\'operator\')',
    [prefix],
  );
  assert.equal(await balance('student-a'), null);
  await q('UPDATE "LuminolPointsPolicy" SET enabled=true WHERE id=$1', [
    prefix,
  ]);
  assert.deepEqual(await balance('student-a'), {
    availablePoints: 0,
    reviewRequired: false,
  });
  assert.equal(await balance('operator'), null);
  await assert.rejects(
    q('UPDATE "LuminolPointsPolicy" SET "pointsPerBlock"=200 WHERE id=$1', [
      prefix,
    ]),
    /immutable/,
  );
  check('explicit policy activation; immutable rate; student-only balance');
  await assert.rejects(award('student-a', 'enroll-a', 'p-a'), /not authorized/);
  if (attendanceOnly) {
    await assert.rejects(
      award('operator', 'enroll-a', 'p-a'),
      /verified attendance required/,
    );
    await assert.rejects(
      award('operator', 'enroll-b', 'p-b'),
      /verified attendance required/,
    );
    await assert.rejects(
      q(
        'INSERT INTO "LuminolPointsEntry" ("operationKey","userId","actorUserId",kind,delta,"policyId","paymentIntentId","enrollmentId") VALUES ($1,$2,$3,\'EARN\',$4,$5,$6,$7)',
        ['earn:p-a', 'student-a', 'operator', 20, prefix, 'p-a', 'enroll-a'],
      ),
      /verified attendance required/,
    );
    assert.equal(await count(), 0);
    assert.deepEqual(await balance('student-a'), {
      availablePoints: 0,
      reviewRequired: false,
    });
    check('payment-only award and direct legacy EARN insert both fail closed');
    return;
  }
  await assert.rejects(award('operator', 'enroll-b', 'p-a'), /student payment/);
  await assert.rejects(award('operator', 'enroll-a', 'p-missing'), /receipt/);
  await assert.rejects(
    award('operator', 'enroll-a', 'p-unpaid'),
    /Paid individual/,
  );
  assert.equal(await count(), 0);
  check(
    'unauthorized, cross-student, missing receipt and unpaid invoice rejected',
  );
  assert.equal(await award('operator', 'enroll-a', 'p-a'), 'earn:p-a');
  assert.equal(await award('operator', 'enroll-a', 'p-a'), 'earn:p-a');
  await assert.rejects(
    award('operator', 'enroll-another', 'p-a'),
    /different enrollment/,
  );
  assert.equal(await count(), 1);
  assert.deepEqual(await balance('student-a'), {
    availablePoints: 20,
    reviewRequired: false,
  });
  assert.deepEqual(await balance('student-b'), {
    availablePoints: 0,
    reviewRequired: false,
  });
  await assert.rejects(
    q(
      'INSERT INTO "LuminolPointsEntry" ("operationKey","userId","actorUserId",kind,delta,"policyId","paymentIntentId","enrollmentId") VALUES (\'earn:p-b\',\'student-b\',\'operator\',\'EARN\',999,$1,\'p-b\',\'enroll-b\')',
      [prefix],
    ),
    /does not match/,
  );
  await assert.rejects(
    q(
      'UPDATE "LuminolPointsAccount" SET balance=100 WHERE "userId"=\'student-a\'',
    ),
    /derived/,
  );
  await assert.rejects(
    q(
      'UPDATE "LuminolPointsEntry" SET delta=1 WHERE "operationKey"=\'earn:p-a\'',
    ),
    /append-only/,
  );
  await assert.rejects(
    q('DELETE FROM "LuminolPointsEntry" WHERE "operationKey"=\'earn:p-a\''),
    /append-only/,
  );
  check(
    'derived award exactly once, immutable history and projection, no arbitrary credit',
  );
  for (const [id, cost, enabled] of [
    ['reward', 15, true],
    ['expensive', 25, true],
    ['inactive', 1, false],
    ['cheap', 5, true],
  ]) {
    await q(
      'INSERT INTO "LuminolPointsReward" (id,kind,title,"pointsCost",enabled,"createdByUserId") VALUES ($1,\'FREE_MATERIAL\',$1,$2,$3,\'operator\')',
      [id, cost, enabled],
    );
  }
  await assert.rejects(
    reserve('student-a', 'student-a', 'reward', 'request-unauth'),
    /not authorized/,
  );
  await assert.rejects(
    reserve('operator', 'student-a', 'inactive', 'request-inactive'),
    /not enabled/,
  );
  await assert.rejects(
    reserve('operator', 'student-a', 'expensive', 'request-expensive'),
    /Insufficient/,
  );
  const first = await reserve(
    'operator',
    'student-a',
    'reward',
    'request-first',
  );
  assert.equal(
    await reserve('operator', 'student-a', 'reward', 'request-first'),
    first,
  );
  await assert.rejects(
    reserve('operator', 'student-a', 'cheap', 'request-first'),
    /different reward/,
  );
  assert.equal((await balance('student-a')).availablePoints, 5);
  await assert.rejects(
    reserve('operator', 'student-a', 'reward', 'request-second'),
    /Insufficient/,
  );
  assert.equal(await compensate('operator', first), 'release:' + first);
  assert.equal(await compensate('operator', first), 'release:' + first);
  assert.equal((await balance('student-a')).availablePoints, 20);
  check(
    'reward prices from configured catalog, no overspend, idempotent reservation/release',
  );
  // Simultaneous requests are checked by the single-row conditional wallet
  // update. On real PostgreSQL, a Pool can execute these on separate sessions.
  const competing = await Promise.allSettled([
    reserve('operator', 'student-a', 'reward', 'request-race-1'),
    reserve('operator', 'student-a', 'reward', 'request-race-2'),
  ]);
  assert.equal(competing.filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await balance('student-a')).availablePoints, 5);
  await assert.rejects(
    compensate('operator', 'earn:p-a'),
    /Successful refund required/,
  );
  await refund('p-a');
  assert.deepEqual(await balance('student-a'), {
    availablePoints: 0,
    reviewRequired: true,
  });
  await assert.rejects(
    reserve('operator', 'student-a', 'cheap', 'request-refund'),
    /refund review/,
  );
  assert.equal(await compensate('operator', 'earn:p-a'), 'refund:earn:p-a');
  assert.equal(await compensate('operator', 'earn:p-a'), 'refund:earn:p-a');
  assert.equal(
    Number(
      await scalar(
        'SELECT balance FROM "LuminolPointsAccount" WHERE "userId"=\'student-a\'',
      ),
    ),
    -15,
  );
  assert.deepEqual(await balance('student-a'), {
    availablePoints: 0,
    reviewRequired: false,
  });
  assert.equal(await award('operator', 'enroll-b', 'p-b'), 'earn:p-b');
  assert.deepEqual(await balance('student-b'), {
    availablePoints: 20,
    reviewRequired: false,
  });
  check(
    'competing reservations do not overdraw; refunds freeze then compensate; deficits have no spendable value',
  );
  await q('UPDATE "LuminolPointsPolicy" SET enabled=false WHERE id=$1', [
    prefix,
  ]);
  assert.equal(await balance('student-a'), null);
  assert.equal(await balance('student-b'), null);
  await assert.rejects(award('operator', 'enroll-b', 'p-b'), /disabled/);
  await assert.rejects(
    reserve('operator', 'student-b', 'reward', 'request-disabled'),
    /disabled/,
  );
  check('disable hides balances and blocks new earn/reservation');
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const url = process.env.TEST_DATABASE_URL;
  if (
    !url ||
    process.env.LUMINOL_POINTS_TEST_DISPOSABLE !== '1' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname)
  ) {
    throw new Error(
      'Use an explicitly disposable, local, migrated TEST_DATABASE_URL only',
    );
  }
  const { Pool } = await import('pg');
  const db = new Pool({ connectionString: url, max: 2 });
  try {
    await runPointsContract(db);
  } finally {
    await db.end();
  }
}
