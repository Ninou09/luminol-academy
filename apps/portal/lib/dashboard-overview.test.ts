import { describe, expect, it } from 'vitest';
import {
  courseAccessOnDashboard,
  selectNextCourse,
} from './dashboard-overview';
import type { LearnerCourse } from './dashboard';

const now = new Date('2026-12-26T12:00:00Z');
const base: LearnerCourse = {
  id: 'course',
  enrollmentId: 'enrollment',
  slug: 'course',
  title: 'Course',
  status: 'ACTIVE',
  progress: 10,
  completedLessons: 1,
  totalLessons: 10,
  enrolledAt: now,
  lastActivityAt: null,
  expiresAt: null,
  coursePublished: true,
};
describe('student overview', () => {
  it('does not resume pending, expired, cancelled or completed courses', () => {
    expect(
      selectNextCourse(
        [
          { ...base, status: 'PENDING' },
          { ...base, expiresAt: now },
          { ...base, status: 'CANCELLED' },
          { ...base, status: 'COMPLETED' },
          { ...base, coursePublished: false },
        ],
        now,
      ),
    ).toBeNull();
  });
  it('selects the most recently active eligible course', () => {
    const current = { ...base, id: 'recent', lastActivityAt: now };
    expect(
      selectNextCourse([{ ...base, enrolledAt: new Date(0) }, current], now)
        ?.id,
    ).toBe('recent');
  });
  it('permits completed material only while eligible, and never enables a pending enrolment', () => {
    expect(courseAccessOnDashboard({ ...base, status: 'COMPLETED' }, now)).toBe(
      true,
    );
    expect(courseAccessOnDashboard({ ...base, status: 'PENDING' }, now)).toBe(
      false,
    );
    expect(courseAccessOnDashboard({ ...base, expiresAt: now }, now)).toBe(
      false,
    );
  });
});
