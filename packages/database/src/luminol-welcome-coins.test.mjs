import test from 'node:test';
import assert from 'node:assert/strict';
import { assessWelcomeCoins } from './luminol-welcome-coins.ts';

const sample = () => ({
  featureEnabled: true,
  policy: {
    version: 'v1',
    enabled: true,
    approved: true,
    eligibleFromMs: 100,
    amount: 20,
  },
  identity: {
    providerInstanceId: 'issuer-1',
    subjectId: 'user-1',
    firstVerifiedSignupAtMs: 100,
    primaryEmailVerified: true,
    active: true,
    student: true,
  },
  history: {
    providerInstanceId: 'issuer-1',
    subjectId: 'user-1',
    status: 'first-confirmed',
  },
  nowMs: 200,
});

test('synthetic first verified signup after cutoff only produces eligibility, never a balance', () => {
  assert.deepEqual(assessWelcomeCoins(sample()), {
    eligible: true,
    policyVersion: 'v1',
  });
});
test('inactive by default and requires explicit approval and gate', () => {
  for (const change of [{ enabled: false }, { approved: false }]) {
    const x = sample();
    x.policy = { ...x.policy, ...change };
    assert.deepEqual(assessWelcomeCoins(x), {
      eligible: false,
      reason: 'disabled',
    });
  }
  assert.equal(
    assessWelcomeCoins({ ...sample(), featureEnabled: false }).eligible,
    false,
  );
  assert.equal(
    assessWelcomeCoins({ ...sample(), policy: null }).eligible,
    false,
  );
});
test('duplicate, relogin and policy change never make an already-awarded subject eligible', () => {
  const x = sample();
  x.history.status = 'already-awarded';
  assert.equal(assessWelcomeCoins(x).reason, 'already-awarded');
  x.policy.version = 'v2';
  x.nowMs = 999;
  assert.equal(assessWelcomeCoins(x).reason, 'already-awarded');
});
test('re-registration and identity binding uncertainty require review', () => {
  const x = sample();
  x.history.status = 'unknown';
  assert.equal(assessWelcomeCoins(x).reason, 'unresolved-history');
  for (const changed of [
    { subjectId: 'new-subject' },
    { providerInstanceId: 'another-instance' },
  ]) {
    const y = sample();
    y.identity = { ...y.identity, ...changed };
    assert.equal(assessWelcomeCoins(y).reason, 'unresolved-history');
  }
});
test('non-student, inactive, missing or unverified identity never qualifies', () => {
  for (const change of [
    { student: false },
    { active: false },
    { primaryEmailVerified: false },
    { subjectId: '' },
  ]) {
    const x = sample();
    x.identity = { ...x.identity, ...change };
    assert.equal(assessWelcomeCoins(x).reason, 'unverified-identity');
  }
});
test('historical, future, malformed signup date and invalid policy amounts fail closed', () => {
  for (const [at, reason] of [
    [99, 'before-cutoff'],
    [201, 'invalid-signup-time'],
    [NaN, 'invalid-signup-time'],
  ]) {
    const x = sample();
    x.identity.firstVerifiedSignupAtMs = at;
    assert.equal(assessWelcomeCoins(x).reason, reason);
  }
  for (const amount of [0, -5, 2.1, 1000001, Infinity]) {
    const x = sample();
    x.policy.amount = amount;
    assert.equal(assessWelcomeCoins(x).reason, 'invalid-policy');
  }
  const x = sample();
  x.policy.version = '';
  assert.equal(assessWelcomeCoins(x).reason, 'invalid-policy');
});
