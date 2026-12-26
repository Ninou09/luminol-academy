import { describe, expect, it } from 'vitest';
import { isStudentDemoEnabled, getStudentDemoData } from './student-demo';
import { courseAccessOnDashboard } from './dashboard-overview';

describe('student design preview', () => {
  it('only enables explicitly local development or Vercel preview', () => {
    expect(
      isStudentDemoEnabled({ NODE_ENV: 'production', VERCEL_ENV: 'preview' }),
    ).toBe(true);
    expect(isStudentDemoEnabled({ NODE_ENV: 'development' })).toBe(true);
    expect(
      isStudentDemoEnabled({
        NODE_ENV: 'production',
        VERCEL_ENV: 'production',
      }),
    ).toBe(false);
    expect(isStudentDemoEnabled({ NODE_ENV: 'production' })).toBe(false);
    expect(
      isStudentDemoEnabled({
        NODE_ENV: 'development',
        VERCEL_ENV: 'production',
      }),
    ).toBe(false);
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'uses fictional localized data and no active access to pending courses in %s',
    (locale) => {
      const now = new Date('2026-12-26T20:00:00Z');
      const { dashboard, nextSession } = getStudentDemoData(locale, now);
      expect(dashboard.courses.every((c) => c.id.startsWith('demo-'))).toBe(
        true,
      );
      expect(
        dashboard.courses.filter((c) => courseAccessOnDashboard(c, now)),
      ).toHaveLength(1);
      expect(nextSession.startsAt > now).toBe(true);
      expect(nextSession.id).toBe('demo-session');
      expect(dashboard.certificates).toEqual([]);
    },
  );
});
