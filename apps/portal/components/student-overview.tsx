import {
  formatLocalizedDate,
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
import type { LearnerSessionScheduleItem } from '../lib/learner-session-schedule';
import { getWebsiteHref } from '../lib/website-url';

const iconPaths = {
  catalogue: 'M12 3 21 8 12 13 3 8 12 3ZM3 12l9 5 9-5M3 16l9 5 9-5',
  progress: 'M4 20V4m0 16h16M8 15l4-4 3 2 5-7',
  finance: 'M3 6h18v12H3zM3 10h18M7 15h3',
  consultation: 'M4 12a8 8 0 1 1 4 7l-4 1 1-4',
  notifications: 'M18 8a6 6 0 1 0-12 0c0 6-2 6-2 8h16c0-2-2-2-2-8M10 20h4',
  contact: 'M3 5h18v14H3zM3 6l9 7 9-7',
  arrow: 'M6 18 18 6M8 6h10v10',
} as const;

function StudentIcon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

export function StudentOverview({
  locale,
  dashboard,
  nextSession,
  now,
  demo = false,
}: {
  locale: Locale;
  dashboard: LearnerDashboard;
  nextSession: LearnerSessionScheduleItem | null;
  now: Date;
  demo?: boolean;
}) {
  const copy = dashboardOverviewCopy[locale];
  const next = selectNextCourse(dashboard.courses, now);
  const number = (value: number) => formatLocalizedNumber(value, locale);
  const actions = [
    {
      label: copy.catalogue,
      href: getWebsiteHref(locale, '/programmes'),
      icon: 'catalogue' as const,
      external: true,
    },
    {
      label: copy.learning,
      href: localizeHref(locale, '/progress'),
      icon: 'progress' as const,
      external: false,
    },
    {
      label: copy.finance,
      href: localizeHref(locale, '/finance'),
      icon: 'finance' as const,
      external: false,
    },
    {
      label: copy.consultation,
      href: getWebsiteHref(locale, '/consultations'),
      icon: 'consultation' as const,
      external: true,
    },
    {
      label: copy.notifications,
      href: localizeHref(locale, '/notifications'),
      icon: 'notifications' as const,
      external: false,
    },
    {
      label: copy.contact,
      href: getWebsiteHref(locale, '/contact'),
      icon: 'contact' as const,
      external: true,
    },
  ];
  return (
    <section className="student-overview" aria-label={copy.workspace}>
      <div className="student-overview-grid">
        <article
          className="student-next"
          aria-labelledby="student-next-heading"
        >
          <p className="student-kicker">{copy.next}</p>
          <h2 id="student-next-heading" dir="auto">
            {next?.title ?? copy.ready}
          </h2>
          {next ? (
            <>
              <div className="student-next-progress">
                <span>{copy.learning}</span>
                <strong>{number(next.progress)}%</strong>
              </div>
              <progress
                max={100}
                value={next.progress}
                aria-label={copy.learning}
              />
              <Link
                className="student-gold-action"
                href={
                  demo
                    ? '#demo-programmes'
                    : localizeHref(
                        locale,
                        `/courses/${encodeURIComponent(next.slug)}`,
                      )
                }
              >
                {copy.resume}
                <StudentIcon name="arrow" />
              </Link>
            </>
          ) : (
            <>
              <p>{copy.readyBody}</p>
              <a
                className="student-gold-action"
                href={
                  demo
                    ? '#demo-programmes'
                    : getWebsiteHref(locale, '/programmes')
                }
              >
                {copy.catalogue}
                <StudentIcon name="arrow" />
              </a>
            </>
          )}
        </article>
        <article
          className="student-calendar"
          aria-labelledby="student-calendar-heading"
        >
          <p className="student-kicker">{copy.upcoming}</p>
          <h2 id="student-calendar-heading">{copy.schedule}</h2>
          {nextSession ? (
            <div className="student-session">
              <strong dir="auto">
                {nextSession.title || nextSession.course.title}
              </strong>
              <p dir="auto">{nextSession.course.title}</p>
              <time dateTime={nextSession.startsAt.toISOString()}>
                {formatLocalizedDate(nextSession.startsAt, locale, {
                  day: 'numeric',
                  month: 'long',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: nextSession.timeZone,
                })}
              </time>
              <span dir="ltr">{nextSession.timeZone}</span>
            </div>
          ) : (
            <p>{copy.noSession}</p>
          )}
          <Link
            className="student-calendar-link"
            href={demo ? '#demo-calendar' : localizeHref(locale, '/schedule')}
          >
            {copy.schedule}
            <StudentIcon name="arrow" />
          </Link>
        </article>
      </div>
      <nav className="student-shortcuts" aria-label={copy.support}>
        {actions.map(({ label, href, icon, external }) =>
          demo ? (
            <a
              key={href}
              href={`#demo-${icon === 'catalogue' ? 'programmes' : icon}`}
            >
              <span aria-hidden="true">
                <StudentIcon name={icon} />
              </span>
              {label}
            </a>
          ) : external ? (
            <a key={href} href={href}>
              <span aria-hidden="true">
                <StudentIcon name={icon} />
              </span>
              {label}
            </a>
          ) : (
            <Link key={href} href={href}>
              <span aria-hidden="true">
                <StudentIcon name={icon} />
              </span>
              {label}
            </Link>
          ),
        )}
      </nav>
    </section>
  );
}
