import { describe, expect, it } from 'vitest';
import { isLearnerDemoEnabled } from './learner-demo';

describe('isolated learner demo', () => {
  it('is never a production authentication substitute', () => {
    expect(isLearnerDemoEnabled({ NODE_ENV: 'production' })).toBe(false);
    expect(
      isLearnerDemoEnabled({
        NODE_ENV: 'development',
        VERCEL_ENV: 'production',
      }),
    ).toBe(false);
    expect(
      isLearnerDemoEnabled({
        NODE_ENV: 'production',
        VERCEL_ENV: 'production',
      }),
    ).toBe(false);
  });
  it('allows preview and local development only', () => {
    expect(
      isLearnerDemoEnabled({ NODE_ENV: 'production', VERCEL_ENV: 'preview' }),
    ).toBe(true);
    expect(isLearnerDemoEnabled({ NODE_ENV: 'development' })).toBe(true);
    expect(isLearnerDemoEnabled({})).toBe(false);
  });
});
