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
  const href = next
    ? localizeHref(locale, `/courses/${encodeURIComponent(next.slug)}`)
    : localizeHref(locale, pending ? '/courses' : '/catalogue');
  return (
    <section className="student-overview" aria-label={copy.workspace}>
      <article className="student-next" aria-labelledby="student-next-heading">
        <p className="student-kicker">{copy.next}</p>
        <h2 id="student-next-heading" dir="auto">
          {next?.title ?? (pending ? copy.awaiting : copy.ready)}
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
          <p>{pending ? copy.awaitingBody : copy.readyBody}</p>
        )}
        <Link href={href} className="student-gold-action">
          {next ? copy.resume : pending ? copy.myCourses : copy.catalogue}
          <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
        </Link>
      </article>
    </section>
  );
}
