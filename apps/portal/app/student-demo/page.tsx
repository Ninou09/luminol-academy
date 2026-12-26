import {
  formatLocalizedDate,
  formatLocalizedNumber,
  getCommonDictionary,
  localizeHref,
} from '@luminol/localization';
import { Wordmark } from '@luminol/ui';
import { notFound } from 'next/navigation';
import { PortalLanguageSwitcher } from '../../components/portal-language-switcher';
import { StudentCatalogue } from '../../components/student-catalogue';
import { StudentOverview } from '../../components/student-overview';
import { StudentSidebar } from '../../components/student-sidebar';
import { StudentSidePanel } from '../../components/student-side-panel';
import { StudentPointsBadge } from '../../components/student-points-badge';
import { StudentCalendarMonth } from '../../components/student-calendar-month';
import { getPortalRequestLocale } from '../../lib/request-locale';
import {
  getStudentDemoData,
  isStudentDemoEnabled,
  studentDemoCopy,
} from '../../lib/student-demo';

export default async function StudentDemoPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  if (!isStudentDemoEnabled()) notFound();
  const locale = await getPortalRequestLocale();
  const copy = studentDemoCopy[locale];
  const common = getCommonDictionary(locale);
  const now = new Date();
  const { dashboard, nextSession } = getStudentDemoData(locale, now);
  const number = (v: number) => formatLocalizedNumber(v, locale);
  const raw = (await searchParams).view;
  const view =
    typeof raw === 'string' &&
    [
      'home',
      'courses',
      'catalogue',
      'schedule',
      'finance',
      'consultation',
      'account',
      'help',
    ].includes(raw)
      ? raw === 'consultation'
        ? 'help'
        : raw
      : 'home';
  const href = (target: string) =>
    localizeHref(
      locale,
      `/student-demo${target === 'home' ? '' : `?view=${target}`}`,
    );
  const views = {
    home: copy.title,
    courses: copy.programmes,
    catalogue: copy.programmes,
    schedule: copy.calendar,
    finance: copy.finances,
    consultation: copy.consultations,
    account: copy.profile,
    help: copy.contact,
  };
  const heading = views[view as keyof typeof views];
  const courseCards = (
    <section
      className="dashboard-section"
      id="demo-programmes"
      aria-labelledby="demo-course-title"
    >
      <div className="section-heading">
        <h2 id="demo-course-title">{copy.programmes}</h2>
      </div>
      <div className="course-grid">
        {dashboard.courses.map((course) => (
          <article className="course-card" key={course.id}>
            <div className="course-content">
              <div className="course-meta">
                <span
                  className={`status status-${course.status.toLowerCase()}`}
                >
                  {course.status === 'ACTIVE' ? copy.active : copy.pending}
                </span>
              </div>
              <h3>{course.title}</h3>
              {course.status === 'ACTIVE' ? (
                <>
                  <div className="progress-copy">
                    <span>{copy.progress}</span>
                    <strong>{number(course.progress)}%</strong>
                  </div>
                  <progress
                    value={course.progress}
                    max={100}
                    aria-label={copy.progress}
                  />
                  <p>
                    {number(course.completedLessons)} /{' '}
                    {number(course.totalLessons)}
                  </p>
                </>
              ) : (
                <p>{copy.locked}</p>
              )}
            </div>
          </article>
        ))}
      </div>
      <a className="student-calendar-link" href={href('catalogue')}>
        {copy.explore}
      </a>
    </section>
  );
  return (
    <main className="student-demo">
      <header className="portal-header">
        <a className="brand-link" href={href('home')}>
          <Wordmark />
        </a>
        <div className="portal-account">
          <PortalLanguageSwitcher
            locale={locale}
            label={common.languageSelectorLabel}
          />
          <StudentPointsBadge locale={locale} demo />
          <a
            className="student-calendar-link"
            href={localizeHref(locale, '/sign-in')}
          >
            {copy.signIn}
          </a>
        </div>
      </header>
      <StudentSidebar locale={locale} demo />
      <div className="dashboard-shell student-dashboard">
        <section className="dashboard-intro" aria-labelledby="demo-title">
          <div>
            <p className="eyebrow">{copy.demo}</p>
            <h1 id="demo-title">{heading}</h1>
            <p>{copy.notice}</p>
          </div>
          <span className="demo-chip">{copy.example}</span>
        </section>
        {view === 'home' ? (
          <div className="student-workspace-content">
            <div className="student-main-column">
              <StudentOverview
                locale={locale}
                dashboard={dashboard}
                now={now}
                demo
              />
              {courseCards}
            </div>
            <StudentSidePanel
              locale={locale}
              sessions={[nextSession]}
              now={now}
              demo
            />
          </div>
        ) : view === 'courses' ? (
          courseCards
        ) : view === 'catalogue' ? (
          <div className="student-demo-catalogue">
            <StudentCatalogue
              locale={locale}
              accessibleCourseSlugs={['acceptance-commitment-therapy-act']}
              demo
            />
          </div>
        ) : view === 'schedule' ? (
          <section className="demo-detail" id="demo-calendar">
            <StudentCalendarMonth
              locale={locale}
              now={now.toISOString()}
              events={[
                {
                  id: nextSession.id,
                  title: nextSession.title ?? nextSession.course.title,
                  startsAt: nextSession.startsAt.toISOString(),
                  timeZone: nextSession.timeZone,
                },
              ]}
            />
            <p className="student-kicker">{copy.example}</p>
            <h2>{nextSession.title}</h2>
            <strong>{nextSession.course.title}</strong>
            <time dateTime={nextSession.startsAt.toISOString()}>
              {formatLocalizedDate(nextSession.startsAt, locale, {
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Africa/Algiers',
              })}
            </time>
            <p>{copy.noMeeting}</p>
          </section>
        ) : view === 'finance' ? (
          <section className="demo-detail">
            <h2>{copy.finances}</h2>
            <p>{copy.financeText}</p>
          </section>
        ) : view === 'consultation' ? (
          <section className="demo-detail">
            <h2>{copy.consultations}</h2>
            <p>{copy.consultationText}</p>
            <a className="student-calendar-link" href={href('help')}>
              {copy.contact}
            </a>
          </section>
        ) : view === 'account' ? (
          <div className="demo-detail-grid">
            <article className="demo-detail">
              <h2>{copy.profile}</h2>
              <p>{copy.example}</p>
            </article>
            <article className="demo-detail">
              <h2>{copy.points}</h2>
              <strong>{number(120)}</strong>
              <p>{copy.pointsText}</p>
            </article>
            <article className="demo-detail">
              <h2>{copy.notifications}</h2>
              <p>{copy.notificationText}</p>
            </article>
          </div>
        ) : (
          <section className="demo-detail">
            <h2>{copy.contact}</h2>
            <p>{copy.contactText}</p>
            <h2>{copy.consultations}</h2>
            <p>{copy.consultationText}</p>
          </section>
        )}
      </div>
    </main>
  );
}
