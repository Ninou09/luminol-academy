/** Pure eligibility preview. Never inserts ledger entries, grants rewards, or reads provider data.
 * Callers must obtain identity and history evidence on the trusted server.
 */
export const PROPOSED_WELCOME_COINS = 20;

export type WelcomeCoinsPolicy = {
  version: string;
  enabled: boolean;
  approved: boolean;
  eligibleFromMs: number;
  amount: number;
};

type History = 'first-confirmed' | 'already-awarded' | 'unknown';

type WelcomeCoinsInput = {
  featureEnabled: boolean;
  policy: WelcomeCoinsPolicy | null;
  identity: {
    providerInstanceId: string;
    subjectId: string;
    firstVerifiedSignupAtMs: number;
    primaryEmailVerified: boolean;
    active: boolean;
    student: boolean;
  };
  history: {
    providerInstanceId: string;
    subjectId: string;
    status: History;
  };
  nowMs: number;
};

type Rejection =
  | 'disabled'
  | 'invalid-policy'
  | 'unverified-identity'
  | 'invalid-signup-time'
  | 'before-cutoff'
  | 'already-awarded'
  | 'unresolved-history';

type Assessment =
  | { eligible: true; policyVersion: string }
  | { eligible: false; reason: Rejection };

export function assessWelcomeCoins(input: WelcomeCoinsInput): Assessment {
  const { featureEnabled, policy, identity, history, nowMs } = input;
  const reject = (reason: Rejection): Assessment => ({
    eligible: false,
    reason,
  });
  if (
    featureEnabled !== true ||
    policy?.enabled !== true ||
    policy.approved !== true
  )
    return reject('disabled');
  if (
    !/^[A-Za-z0-9._-]{1,64}$/.test(policy.version) ||
    !Number.isSafeInteger(policy.amount) ||
    policy.amount < 1 ||
    policy.amount > 1_000_000 ||
    !Number.isSafeInteger(policy.eligibleFromMs) ||
    policy.eligibleFromMs < 0
  )
    return reject('invalid-policy');
  if (
    !identity.providerInstanceId.trim() ||
    !identity.subjectId.trim() ||
    identity.active !== true ||
    identity.student !== true ||
    identity.primaryEmailVerified !== true
  )
    return reject('unverified-identity');
  if (
    !Number.isSafeInteger(nowMs) ||
    !Number.isSafeInteger(identity.firstVerifiedSignupAtMs) ||
    identity.firstVerifiedSignupAtMs < 0 ||
    identity.firstVerifiedSignupAtMs > nowMs
  )
    return reject('invalid-signup-time');
  if (identity.firstVerifiedSignupAtMs < policy.eligibleFromMs)
    return reject('before-cutoff');
  // History is independent of policy version. Do not equate absence of rows,
  // a fresh local profile, or a new provider subject with a first signup.
  if (
    history.providerInstanceId !== identity.providerInstanceId ||
    history.subjectId !== identity.subjectId
  )
    return reject('unresolved-history');
  if (history.status === 'already-awarded') return reject('already-awarded');
  if (history.status !== 'first-confirmed') return reject('unresolved-history');
  // Intentionally returns no coin amount, balance or write authorization.
  // A future atomic grant must recheck all facts and claim the stable key.
  return { eligible: true, policyVersion: policy.version };
}
