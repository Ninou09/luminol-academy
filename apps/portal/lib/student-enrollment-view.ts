import type { LearnerCourse } from './dashboard';
import { isLearnerEnrollmentAccessible } from './learner-enrollment-access';

export const enrollmentViews = [
  'active',
  'pending',
  'completed',
  'unavailable',
] as const;
export type StudentEnrollmentView = (typeof enrollmentViews)[number];

export function getStudentEnrollmentView(
  course: LearnerCourse,
  now: Date,
): StudentEnrollmentView {
  if (
    course.status === 'PENDING' &&
    course.coursePublished &&
    (!course.expiresAt || course.expiresAt > now)
  )
    return 'pending';
  if (!isLearnerEnrollmentAccessible(course, now)) return 'unavailable';
  return course.status === 'COMPLETED' ? 'completed' : 'active';
}

export function groupStudentEnrollments(
  courses: readonly LearnerCourse[],
  now: Date,
) {
  return enrollmentViews
    .map((id) => ({
      id,
      courses: courses.filter(
        (course) =>
          course.status !== 'CANCELLED' &&
          getStudentEnrollmentView(course, now) === id,
      ),
    }))
    .filter((group) => group.courses.length > 0);
}
