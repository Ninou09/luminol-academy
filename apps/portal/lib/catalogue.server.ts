import 'server-only';
import { db } from '@luminol/database';
import { getLearnerEnrollmentAccessWhere } from './learner-enrollment-access';

/** Read only exact published, unexpired, confirmed enrolments for this session. */
export async function getAccessibleCatalogueCourseSlugs(
  userId: string,
): Promise<string[]> {
  const rows = await db.enrollment.findMany({
    where: getLearnerEnrollmentAccessWhere(userId, new Date(), 'read'),
    select: { course: { select: { slug: true } } },
  });
  return rows.map(({ course }) => course.slug);
}
