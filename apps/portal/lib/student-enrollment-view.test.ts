import { describe, expect, it } from 'vitest';
import {
  getStudentEnrollmentView,
  groupStudentEnrollments,
} from './student-enrollment-view';
import type { LearnerCourse } from './dashboard';

const now = new Date('2026-12-27T00:00:00Z');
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

describe('student enrollment view', () => {
  it('distinguishes confirmed, pending, completed and unavailable access', () => {
    expect(getStudentEnrollmentView(base, now)).toBe('active');
    expect(getStudentEnrollmentView({ ...base, status: 'PENDING' }, now)).toBe(
      'pending',
    );
    expect(
      getStudentEnrollmentView({ ...base, status: 'COMPLETED' }, now),
    ).toBe('completed');
    expect(getStudentEnrollmentView({ ...base, expiresAt: now }, now)).toBe(
      'unavailable',
    );
    expect(
      getStudentEnrollmentView({ ...base, coursePublished: false }, now),
    ).toBe('unavailable');
    expect(
      getStudentEnrollmentView({ ...base, status: 'CANCELLED' }, now),
    ).toBe('unavailable');
  });
  it('keeps expired and unpublished completed courses in history without granting access', () => {
    expect(
      getStudentEnrollmentView(
        { ...base, status: 'COMPLETED', expiresAt: now },
        now,
      ),
    ).toBe('unavailable');
    expect(
      getStudentEnrollmentView(
        { ...base, status: 'COMPLETED', coursePublished: false },
        now,
      ),
    ).toBe('unavailable');
  });
  it('groups actual records once; cancelled enrollment stays unavailable', () => {
    const courses = [
      base,
      { ...base, enrollmentId: 'p', status: 'PENDING' as const },
      { ...base, enrollmentId: 'c', status: 'COMPLETED' as const },
      { ...base, enrollmentId: 'e', expiresAt: now },
      { ...base, enrollmentId: 'x', status: 'CANCELLED' as const },
    ];
    const groups = groupStudentEnrollments(courses, now);
    expect(
      groups.map((g) => [g.id, g.courses.map((course) => course.enrollmentId)]),
    ).toEqual([
      ['active', ['enrollment']],
      ['pending', ['p']],
      ['completed', ['c']],
      ['unavailable', ['e', 'x']],
    ]);
  });
  it('returns an empty list for an account with no enrollments', () => {
    expect(groupStudentEnrollments([], now)).toEqual([]);
  });
});
