import type { CertificateStatus } from '@luminol/database';
import { isLearnerEnrollmentAccessible } from './learner-enrollment-access';

export type EnrollmentStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface DashboardEnrollmentRow {
  id: string;
  status: EnrollmentStatus;
  enrolledAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  expiresAt: Date | null;
  course: {
    id: string;
    slug: string;
    title: string;
    published: boolean;
    lessonIds: string[];
  };
}

export interface DashboardRecordRow {
  courseId: string;
  lessonId: string;
  progress: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  lastActivityAt: Date;
}

export interface DashboardCertificateRow {
  id: string;
  verificationId: string;
  issuedAt: Date;
  revokedAt: Date | null;
  status: CertificateStatus;
  publiclyVisible: boolean;
  recipientName: string | null;
  course: { slug: string; title: string };
}

export function isDashboardCertificateValid(
  certificate: Pick<DashboardCertificateRow, 'status' | 'revokedAt'>,
): boolean {
  return certificate.status === 'ACTIVE' && certificate.revokedAt === null;
}

export interface LearnerCourse {
  id: string;
  enrollmentId: string;
  slug: string;
  title: string;
  status: EnrollmentStatus;
  progress: number;
  completedLessons: number;
  totalLessons: number;
  enrolledAt: Date;
  lastActivityAt: Date | null;
  expiresAt: Date | null;
  coursePublished: boolean;
}

export interface LearnerDashboard {
  courses: LearnerCourse[];
  certificates: DashboardCertificateRow[];
  summary: {
    activeCourses: number;
    completedCourses: number;
    validCertificates: number;
    averageProgress: number;
  };
}

function clampProgress(progress: number) {
  return Math.min(100, Math.max(0, Math.round(progress)));
}

export function buildLearnerDashboard(
  enrollments: DashboardEnrollmentRow[],
  records: DashboardRecordRow[],
  certificates: DashboardCertificateRow[],
  now = new Date(),
): LearnerDashboard {
  const recordsByCourse = new Map<string, DashboardRecordRow[]>();

  for (const record of records) {
    const courseRecords = recordsByCourse.get(record.courseId) ?? [];
    courseRecords.push(record);
    recordsByCourse.set(record.courseId, courseRecords);
  }

  const courses = enrollments
    .filter(({ status }) => status !== 'CANCELLED')
    .map((enrollment) => {
      const lessonIds = new Set(enrollment.course.lessonIds);
      const courseRecords = (
        recordsByCourse.get(enrollment.course.id) ?? []
      ).filter(({ lessonId }) => lessonIds.has(lessonId));
      const progress =
        lessonIds.size > 0
          ? clampProgress(
              courseRecords.reduce(
                (total, record) => total + clampProgress(record.progress),
                0,
              ) / lessonIds.size,
            )
          : enrollment.status === 'COMPLETED'
            ? 100
            : 0;
      const lastActivityAt =
        courseRecords
          .map(({ lastActivityAt }) => lastActivityAt)
          .sort((left, right) => right.getTime() - left.getTime())[0] ?? null;

      return {
        id: enrollment.course.id,
        enrollmentId: enrollment.id,
        slug: enrollment.course.slug,
        title: enrollment.course.title,
        status: enrollment.status,
        progress,
        completedLessons: courseRecords.filter(
          ({ status }) => status === 'COMPLETED',
        ).length,
        totalLessons: lessonIds.size,
        coursePublished: enrollment.course.published,
        enrolledAt: enrollment.enrolledAt,
        lastActivityAt,
        expiresAt: enrollment.expiresAt,
      };
    });

  return {
    courses,
    certificates,
    summary: {
      activeCourses: courses.filter((course) =>
        isLearnerEnrollmentAccessible(course, now, 'active'),
      ).length,
      completedCourses: courses.filter(({ status }) => status === 'COMPLETED')
        .length,
      validCertificates: certificates.filter(isDashboardCertificateValid)
        .length,
      averageProgress:
        courses.length > 0
          ? Math.round(
              courses.reduce((total, course) => total + course.progress, 0) /
                courses.length,
            )
          : 0,
    },
  };
}
