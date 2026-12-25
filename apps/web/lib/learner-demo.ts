/** A UI-only sample. Never enabled on an independently hosted production server. */
export function isLearnerDemoEnabled(
  env: { NODE_ENV?: string; VERCEL_ENV?: string } = process.env,
) {
  return (
    env.VERCEL_ENV === 'preview' ||
    (env.NODE_ENV === 'development' && env.VERCEL_ENV !== 'production')
  );
}
