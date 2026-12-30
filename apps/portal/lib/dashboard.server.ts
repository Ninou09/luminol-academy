import 'server-only';

import { db } from '@luminol/database';

import {
  buildLearnerDashboard,
  type DashboardCertificateRow,
  type DashboardEnrollmentRow,
  type DashboardRecordRow,
} from './dashboard';

export async function getLearnerDashboard(userId: string, now = new Date()) {
  const [enrollments, records, certificates] = await Promise.all([
    db.enrollment.findMany({
      where: { userId },
      select: {
        id: true,
        status: true,
        enrolledAt: true,
        startedAt: true,
        completedAt: true,
        expiresAt: true,
        course: {
          select: {
            id: true,
            slug: true,
            title: true,
            published: true,
            modules: {
              where: { published: true },
              select: {
                lessons: { where: { published: true }, select: { id: true } },
              },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    }),
    db.learningRecord.findMany({
      where: { userId },
      select: {
        courseId: true,
        lessonId: true,
        progress: true,
        status: true,
        lastActivityAt: true,
      },
    }),
    db.certificate.findMany({
      where: { userId },
      select: {
        id: true,
        verificationId: true,
        issuedAt: true,
        revokedAt: true,
        status: true,
        publiclyVisible: true,
        recipientName: true,
        course: { select: { slug: true, title: true } },
      },
      orderBy: { issuedAt: 'desc' },
    }),
  ]);

  return buildLearnerDashboard(
    enrollments.map(({ course, ...enrollment }) => ({
      ...enrollment,
      course: {
        id: course.id,
        slug: course.slug,
        title: course.title,
        published: course.published,
        lessonIds: course.modules.flatMap(({ lessons }) =>
          lessons.map(({ id }) => id),
        ),
      },
    })) satisfies DashboardEnrollmentRow[],
    records as DashboardRecordRow[],
    certificates satisfies DashboardCertificateRow[],
    now,
  );
}
