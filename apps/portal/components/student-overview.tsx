import {
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';
import {
  dashboardOverviewCopy,
  selectNextCourse,
} from '../lib/dashboard-overview';
import type { LearnerDashboard } from '../lib/dashboard';
import { getStudentEnrollmentView } from '../lib/student-enrollment-view';

export function StudentOverview({
  locale,
  dashboard,
  now,
}: {
  locale: Locale;
  dashboard: LearnerDashboard;
  now: Date;
}) {
  const copy = dashboardOverviewCopy[locale];
  const next = selectNextCourse(dashboard.courses, now);
  const pending = dashboard.courses.some(
    (course) => getStudentEnrollmentView(course, now) === 'pending',
  );
  const unavailable = dashboard.courses.some(
    (course) =>
      course.status !== 'CANCELLED' &&
      getStudentEnrollmentView(course, now) === 'unavailable',
  );
  const completed = dashboard.courses.some(
    (course) => getStudentEnrollmentView(course, now) === 'completed',
  );
  const hasExisting = pending || unavailable || completed;
  const title = pending
    ? copy.awaiting
    : unavailable
      ? copy.reviewAccess
      : completed
        ? copy.completedNext
        : copy.ready;
  const body = pending
    ? copy.awaitingBody
    : unavailable
      ? copy.reviewAccessBody
      : completed
        ? copy.completedNextBody
        : copy.readyBody;
  const href = next
    ? localizeHref(locale, `/courses/${encodeURIComponent(next.slug)}`)
    : localizeHref(locale, hasExisting ? '/courses' : '/catalogue');
  return (
    <section className="student-overview" aria-label={copy.workspace}>
      <article className="student-next" aria-labelledby="student-next-heading">
        <p className="student-kicker">{copy.next}</p>
        <h2 id="student-next-heading" dir="auto">
          {next?.title ?? title}
        </h2>
        {next ? (
          <>
            <div className="student-next-progress">
              <span>{copy.learning}</span>
              <strong>{formatLocalizedNumber(next.progress, locale)}%</strong>
            </div>
            <progress
              max={100}
              value={next.progress}
              aria-label={copy.learning}
            />
          </>
        ) : (
          <p>{body}</p>
        )}
        <Link href={href} className="student-gold-action">
          {next ? copy.resume : hasExisting ? copy.myCourses : copy.catalogue}
          <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
        </Link>
      </article>
    </section>
  );
}
