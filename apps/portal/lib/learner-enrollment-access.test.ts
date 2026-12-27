import { describe, expect, it } from 'vitest';

import {
  getLearnerEnrollmentAccessWhere,
  isLearnerEnrollmentAccessible,
} from './learner-enrollment-access';

const now = new Date('2026-12-26T17:00:00.000Z');
const active = {
  status: 'ACTIVE' as const,
  expiresAt: null,
  coursePublished: true,
};

describe('learner enrollment access', () => {
  it('allows active, non-expiring and unexpired confirmed course access', () => {
    expect(isLearnerEnrollmentAccessible(active, now)).toBe(true);
    expect(
      isLearnerEnrollmentAccessible(
        { ...active, expiresAt: new Date(now.getTime() + 1) },
        now,
      ),
    ).toBe(true);
    expect(isLearnerEnrollmentAccessible(active, now, 'active')).toBe(true);
  });

  it('keeps read access for completed enrollments but does not permit live or writable access', () => {
    const completed = { ...active, status: 'COMPLETED' as const };
    expect(isLearnerEnrollmentAccessible(completed, now)).toBe(true);
    expect(isLearnerEnrollmentAccessible(completed, now, 'active')).toBe(false);
  });

  it.each(['PENDING', 'CANCELLED'] as const)(
    'denies %s enrollments regardless of an unexpired date',
    (status) => {
      expect(isLearnerEnrollmentAccessible({ ...active, status }, now)).toBe(
        false,
      );
    },
  );

  it('denies access at the exact expiration instant and afterward, even if completed', () => {
    expect(
      isLearnerEnrollmentAccessible({ ...active, expiresAt: now }, now),
    ).toBe(false);
    expect(
      isLearnerEnrollmentAccessible(
        {
          ...active,
          status: 'COMPLETED',
          expiresAt: new Date(now.getTime() - 1),
        },
        now,
      ),
    ).toBe(false);
  });

  it('denies access when the course is unpublished', () => {
    expect(
      isLearnerEnrollmentAccessible({ ...active, coursePublished: false }, now),
    ).toBe(false);
  });
});

describe('server-side learner ownership scope', () => {
  it('uses the verified learner identifier for both reading and completion', () => {
    const alice = getLearnerEnrollmentAccessWhere(
      'learner-a',
      now,
      'read',
      'academic-course',
    );
    const bob = getLearnerEnrollmentAccessWhere(
      'learner-b',
      now,
      'active',
      'academic-course',
    );
    expect(alice).toEqual({
      userId: 'learner-a',
      status: { in: ['ACTIVE', 'COMPLETED'] },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      course: { published: true, slug: 'academic-course' },
    });
    expect(bob).toEqual({
      ...alice,
      userId: 'learner-b',
      status: { in: ['ACTIVE'] },
    });
  });
});
