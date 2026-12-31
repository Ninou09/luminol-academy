'use server';

import { AuthorizationError, requireUser } from '@luminol/auth';
import { db } from '@luminol/database';
import { localizeHref } from '@luminol/localization';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { getCourseCompletionReturnTo } from '../../../lib/course';
import { getLearnerEnrollmentAccessWhere } from '../../../lib/learner-enrollment-access';
import { getPortalRequestLocale } from '../../../lib/request-locale';

const completionSchema = z.object({
  lessonId: z.string().min(1).max(128),
  redirectTo: z
    .string()
    .max(500)
    .refine((value) => value.startsWith('/courses/'), 'Invalid redirect')
    .optional(),
});

export async function completeLesson(formData: FormData) {
  const user = await requireUser();
  const { lessonId, redirectTo } = completionSchema.parse({
    lessonId: formData.get('lessonId'),
    redirectTo: formData.get('redirectTo') || undefined,
  });

  const now = new Date();
  const activeAccess = getLearnerEnrollmentAccessWhere(user.id, now, 'active');
  const course = await db.$transaction(async (transaction) => {
    // Serialize the mutation with enrollment revocation and content unpublishing.
    // Acquire the exact active ownership rows before updating learning records.
    const locked = await transaction.$queryRaw<{ id: string }[]>`
      SELECT enrollment."id"
      FROM "Enrollment" AS enrollment
      JOIN "Course" AS course ON course."id" = enrollment."courseId"
      JOIN "CourseModule" AS module ON module."courseId" = course."id"
      JOIN "Lesson" AS lesson ON lesson."moduleId" = module."id"
      WHERE enrollment."userId" = ${user.id}
        AND enrollment."status" = 'ACTIVE'::"EnrollmentStatus"
        AND (enrollment."expiresAt" IS NULL OR enrollment."expiresAt" > CURRENT_TIMESTAMP)
        AND course."published" = true AND module."published" = true
        AND lesson."published" = true AND lesson."id" = ${lessonId}
      FOR UPDATE OF enrollment, course, module, lesson
    `;
    if (locked.length !== 1) throw new AuthorizationError();
    const lesson = await transaction.lesson.findFirst({
      where: {
        id: lessonId,
        published: true,
        module: {
          published: true,
          course: {
            enrollments: {
              some: activeAccess,
            },
          },
        },
      },
      select: {
        id: true,
        module: {
          select: {
            course: { select: { id: true, slug: true } },
          },
        },
      },
    });

    if (!lesson) throw new AuthorizationError();

    const course = lesson.module.course;

    const recordKey = {
      userId_courseId_lessonId: {
        userId: user.id,
        courseId: course.id,
        lessonId: lesson.id,
      },
    };
    // The existing enrollment/lesson locks serialize competing completions.
    // A retry must not rewrite the learner's observed completion date or
    // manufacture additional activity for a lesson already completed.
    const existing = await transaction.learningRecord.findUnique({
      where: recordKey,
      select: { status: true },
    });
    if (existing?.status !== 'COMPLETED') {
      await transaction.learningRecord.upsert({
        where: recordKey,
        create: {
          userId: user.id,
          courseId: course.id,
          lessonId: lesson.id,
          status: 'COMPLETED',
          progress: 100,
          startedAt: now,
          completedAt: now,
          lastActivityAt: now,
        },
        update: {
          status: 'COMPLETED',
          progress: 100,
          completedAt: now,
          lastActivityAt: now,
        },
      });
    }

    const publishedLessons = await transaction.lesson.findMany({
      where: {
        published: true,
        module: { published: true, courseId: course.id },
      },
      select: { id: true },
    });
    const lessonCount = publishedLessons.length;
    const completedCount = await transaction.learningRecord.count({
      where: {
        userId: user.id,
        courseId: course.id,
        status: 'COMPLETED',
        lessonId: { in: publishedLessons.map(({ id }) => id) },
      },
    });

    if (lessonCount > 0 && completedCount >= lessonCount) {
      const updated = await transaction.enrollment.updateMany({
        where: {
          ...activeAccess,
          courseId: course.id,
        },
        data: { status: 'COMPLETED', completedAt: now },
      });

      if (updated.count === 1) {
        const enrollment = await transaction.enrollment.findUniqueOrThrow({
          where: {
            userId_courseId: { userId: user.id, courseId: course.id },
          },
          select: { id: true },
        });
        await transaction.enrollmentStatusEvent.create({
          data: {
            enrollmentId: enrollment.id,
            actorUserId: user.id,
            fromStatus: 'ACTIVE',
            toStatus: 'COMPLETED',
          },
        });
      }
    }
    return course;
  });

  revalidatePath('/');
  revalidatePath(`/courses/${course.slug}`);

  if (redirectTo) {
    const locale = await getPortalRequestLocale();
    redirect(
      localizeHref(
        locale,
        getCourseCompletionReturnTo(course.slug, redirectTo),
      ),
    );
  }
}
