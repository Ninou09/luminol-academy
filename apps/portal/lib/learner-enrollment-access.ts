import type { EnrollmentStatus, Prisma } from '@luminol/database';

export type LearnerEnrollmentAccessMode = 'read' | 'active';

function enrollmentStatuses(
  mode: LearnerEnrollmentAccessMode,
): EnrollmentStatus[] {
  return mode === 'active' ? ['ACTIVE'] : ['ACTIVE', 'COMPLETED'];
}

export function isLearnerEnrollmentAccessible(
  enrollment: {
    status: EnrollmentStatus;
    expiresAt: Date | null;
    coursePublished: boolean;
  },
  now: Date,
  mode: LearnerEnrollmentAccessMode = 'read',
): boolean {
  return (
    enrollment.coursePublished &&
    enrollmentStatuses(mode).includes(enrollment.status) &&
    (enrollment.expiresAt === null || enrollment.expiresAt > now)
  );
}

/**
 * This is the server-side enrollment scope for private learning resources.
 * Keep historical records separate; callers must take userId from a verified
 * session, not the browser. Payment confirmation remains the existing
 * Enrollment lifecycle; this scope does not create or confirm enrollments.
 */
export function getLearnerEnrollmentAccessWhere(
  userId: string,
  now: Date,
  mode: LearnerEnrollmentAccessMode = 'read',
  courseSlug?: string,
): Prisma.EnrollmentWhereInput {
  return {
    userId,
    status: { in: enrollmentStatuses(mode) },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    course: {
      published: true,
      ...(courseSlug === undefined ? {} : { slug: courseSlug }),
    },
  };
}

export function getActiveLearnerCohortMembershipWhere(
  userId: string,
  now: Date,
): Prisma.CohortEnrollmentWhereInput {
  return {
    active: true,
    endedAt: null,
    joinedAt: { lte: now },
    enrollment: getLearnerEnrollmentAccessWhere(userId, now, 'active'),
  };
}
