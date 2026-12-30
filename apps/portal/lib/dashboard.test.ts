import { describe, expect, it } from 'vitest';

import {
  buildLearnerDashboard,
  isDashboardCertificateValid,
  type DashboardCertificateRow,
  type DashboardEnrollmentRow,
  type DashboardRecordRow,
} from './dashboard';

const now = new Date('2026-07-25T12:00:00.000Z');

function enrollment(
  overrides: Partial<DashboardEnrollmentRow> = {},
): DashboardEnrollmentRow {
  return {
    id: 'enrollment-1',
    status: 'ACTIVE',
    enrolledAt: now,
    startedAt: now,
    completedAt: null,
    expiresAt: null,
    course: {
      id: 'course-1',
      slug: 'leadership',
      title: 'Leadership',
      published: true,
      lessonIds: ['one', 'two'],
    },
    ...overrides,
  };
}

describe('buildLearnerDashboard', () => {
  it('aggregates lesson progress and learner summary', () => {
    const records: DashboardRecordRow[] = [
      {
        courseId: 'course-1',
        lessonId: 'one',
        progress: 100,
        status: 'COMPLETED',
        lastActivityAt: now,
      },
      {
        courseId: 'course-1',
        lessonId: 'two',
        progress: 50,
        status: 'IN_PROGRESS',
        lastActivityAt: new Date('2026-07-24T12:00:00.000Z'),
      },
    ];
    const certificates: DashboardCertificateRow[] = [
      {
        id: 'certificate-1',
        verificationId: 'verify-1',
        issuedAt: now,
        revokedAt: null,
        status: 'ACTIVE',
        publiclyVisible: false,
        recipientName: null,
        course: { slug: 'leadership', title: 'Leadership' },
      },
    ];

    const dashboard = buildLearnerDashboard(
      [enrollment()],
      records,
      certificates,
    );

    expect(dashboard.courses[0]).toMatchObject({
      progress: 75,
      completedLessons: 1,
      totalLessons: 2,
      lastActivityAt: now,
    });
    expect(dashboard.summary).toEqual({
      activeCourses: 1,
      completedCourses: 0,
      validCertificates: 1,
      averageProgress: 75,
    });
  });

  it('preserves cancelled enrollment history but excludes it from progress', () => {
    const dashboard = buildLearnerDashboard(
      [
        enrollment({
          status: 'COMPLETED',
          course: {
            id: 'course-1',
            slug: 'leadership',
            title: 'Leadership',
            published: true,
            lessonIds: [],
          },
        }),
        enrollment({
          id: 'enrollment-2',
          status: 'CANCELLED',
          course: {
            id: 'course-2',
            slug: 'english',
            title: 'English',
            published: true,
            lessonIds: [],
          },
        }),
      ],
      [],
      [],
    );

    expect(dashboard.courses).toHaveLength(2);
    expect(dashboard.courses[1]?.status).toBe('CANCELLED');
    expect(dashboard.courses[0]?.progress).toBe(100);
    expect(dashboard.summary.completedCourses).toBe(1);
    expect(dashboard.summary.averageProgress).toBe(100);
  });

  it('counts unstarted published lessons and excludes records for hidden lessons', () => {
    const dashboard = buildLearnerDashboard(
      [enrollment()],
      [
        {
          courseId: 'course-1',
          lessonId: 'one',
          progress: 100,
          status: 'COMPLETED',
          lastActivityAt: now,
        },
        {
          courseId: 'course-1',
          lessonId: 'unpublished',
          progress: 100,
          status: 'COMPLETED',
          lastActivityAt: now,
        },
      ],
      [],
    );
    expect(dashboard.courses[0]).toMatchObject({
      progress: 50,
      completedLessons: 1,
      totalLessons: 2,
    });
  });
  it('counts only published, unexpired active enrolments at the same instant', () => {
    const dashboard = buildLearnerDashboard(
      [
        enrollment(),
        enrollment({ id: 'expired', expiresAt: now }),
        enrollment({
          id: 'unpublished',
          course: { ...enrollment().course, published: false },
        }),
        enrollment({ id: 'pending', status: 'PENDING' }),
        enrollment({ id: 'completed', status: 'COMPLETED' }),
        enrollment({
          id: 'upcoming-expiry',
          expiresAt: new Date(now.getTime() + 1),
        }),
      ],
      [],
      [],
      now,
    );
    expect(dashboard.summary.activeCourses).toBe(2);
    expect(dashboard.courses).toHaveLength(6);
  });

  it('does not count or offer publication for revoked and superseded certificates', () => {
    const active: DashboardCertificateRow = {
      id: 'active',
      verificationId: 'verify-active',
      issuedAt: now,
      revokedAt: null,
      status: 'ACTIVE',
      publiclyVisible: true,
      recipientName: null,
      course: { slug: 'leadership', title: 'Leadership' },
    };
    const superseded = {
      ...active,
      id: 'superseded',
      status: 'SUPERSEDED' as const,
    };
    const revoked = { ...active, id: 'revoked', status: 'REVOKED' as const };
    const legacy = { ...active, id: 'legacy', revokedAt: now };
    const dashboard = buildLearnerDashboard(
      [],
      [],
      [active, superseded, revoked, legacy],
      now,
    );
    expect(dashboard.summary.validCertificates).toBe(1);
    expect(dashboard.certificates).toHaveLength(4);
    expect(
      [active, superseded, revoked, legacy].map(isDashboardCertificateValid),
    ).toEqual([true, false, false, false]);
  });

  it('returns safe zero-value empty states', () => {
    expect(buildLearnerDashboard([], [], []).summary).toEqual({
      activeCourses: 0,
      completedCourses: 0,
      validCertificates: 0,
      averageProgress: 0,
    });
  });
});

it('keeps cancelled-only history without active progress', () => {
  const dashboard = buildLearnerDashboard(
    [enrollment({ status: 'CANCELLED' })],
    [],
    [],
    now,
  );
  expect(dashboard.courses).toHaveLength(1);
  expect(dashboard.summary.activeCourses).toBe(0);
  expect(dashboard.summary.completedCourses).toBe(0);
  expect(dashboard.summary.averageProgress).toBe(0);
});
