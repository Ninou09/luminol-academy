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

export function StudentOverview({
  locale,
  dashboard,
  now,
  demo = false,
}: {
  locale: Locale;
  dashboard: LearnerDashboard;
  now: Date;
  demo?: boolean;
}) {
  const copy = dashboardOverviewCopy[locale];
  const next = selectNextCourse(dashboard.courses, now);
  const href = demo
    ? next
      ? '#demo-programmes'
      : localizeHref(locale, '/student-demo?view=catalogue')
    : next
      ? localizeHref(locale, `/courses/${encodeURIComponent(next.slug)}`)
      : localizeHref(locale, '/catalogue');
  return (
    <section className="student-overview" aria-label={copy.workspace}>
      <article className="student-next" aria-labelledby="student-next-heading">
        <p className="student-kicker">{copy.next}</p>
        <h2 id="student-next-heading" dir="auto">
          {next?.title ?? copy.ready}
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
          <p>{copy.readyBody}</p>
        )}
        <Link href={href} className="student-gold-action">
          {next ? copy.resume : copy.catalogue}
          <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
        </Link>
      </article>
    </section>
  );
}
