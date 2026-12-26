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
import { resolveWebsiteOrigin } from '../../lib/website-url';
import { getPortalRequestLocale } from '../../lib/request-locale';
import {
  getStudentDemoData,
  isStudentDemoEnabled,
  studentDemoCopy,
} from '../../lib/student-demo';

export default async function StudentDemoPage() {
  if (!isStudentDemoEnabled()) notFound();
  const locale = await getPortalRequestLocale();
  const copy = studentDemoCopy[locale];
  const common = getCommonDictionary(locale);
  const now = new Date();
  const { dashboard, nextSession } = getStudentDemoData(locale, now);
  const number = (value: number) => formatLocalizedNumber(value, locale);
  const detailCards = [
    { id: 'finance', title: copy.finances, text: copy.financeText },
    { id: 'points', title: copy.points, text: copy.pointsText },
    {
      id: 'consultation',
      title: copy.consultations,
      text: copy.consultationText,
    },
    {
      id: 'notifications',
      title: copy.notifications,
      text: copy.notificationText,
    },
    { id: 'contact', title: copy.contact, text: copy.contactText },
  ];
  return (
    <main className="student-demo">
      <header className="portal-header">
        <a className="brand-link" href={localizeHref(locale, '/student-demo')}>
          <Wordmark />
        </a>
        <div className="portal-account">
          <PortalLanguageSwitcher
            locale={locale}
            label={common.languageSelectorLabel}
          />
          <a
            className="student-calendar-link"
            href={localizeHref(locale, '/sign-in')}
          >
            {copy.signIn}
          </a>
        </div>
      </header>
      <StudentSidebar
        locale={locale}
        demo
        websiteOrigin={resolveWebsiteOrigin()}
      />
      <div className="dashboard-shell student-dashboard">
        <section className="dashboard-intro" aria-labelledby="demo-title">
          <div>
            <p className="eyebrow">{copy.demo}</p>
            <h1 id="demo-title">{copy.title}</h1>
            <p>{copy.notice}</p>
          </div>
          <span className="demo-chip">{copy.example}</span>
        </section>
        <div className="student-workspace-content">
          <div className="student-main-column">
            <StudentOverview
              locale={locale}
              dashboard={dashboard}
              nextSession={nextSession}
              now={now}
              demo
            />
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
                          {course.status === 'ACTIVE'
                            ? copy.active
                            : copy.pending}
                        </span>
                        <span>{copy.sample}</span>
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
                        </>
                      ) : (
                        <p>{copy.locked}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <div className="demo-detail-grid">
              <article id="demo-projects" className="demo-detail">
                <p className="student-kicker">{copy.example}</p>
                <h2>{copy.projects}</h2>
                <p>{copy.projectsText}</p>
              </article>
              <article id="demo-account" className="demo-detail">
                <p className="student-kicker">{copy.example}</p>
                <h2>{copy.profile}</h2>
                <p>{copy.notice}</p>
              </article>
              <article id="demo-progress" className="demo-detail">
                <p className="student-kicker">{copy.example}</p>
                <h2>{copy.progress}</h2>
                <strong>
                  {number(4)} / {number(10)}
                </strong>
                <progress value={4} max={10} aria-label={copy.progress} />
              </article>
              <article id="demo-calendar" className="demo-detail">
                <p className="student-kicker">{copy.example}</p>
                <h2>{copy.calendar}</h2>
                <strong>{nextSession.title}</strong>
                <time dateTime={nextSession.startsAt.toISOString()}>
                  {formatLocalizedDate(nextSession.startsAt, locale, {
                    day: 'numeric',
                    month: 'long',
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Africa/Algiers',
                  })}
                </time>
              </article>
              {detailCards.map((item) => (
                <article
                  className="demo-detail"
                  key={item.id}
                  id={`demo-${item.id}`}
                >
                  <p className="student-kicker">{copy.example}</p>
                  <h2>{item.title}</h2>
                  {item.id === 'points' ? <strong>{number(120)}</strong> : null}
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
            <div id="demo-catalogue" className="student-demo-catalogue">
              <StudentCatalogue
                locale={locale}
                accessibleCourseSlugs={['acceptance-commitment-therapy-act']}
                demo
              />
            </div>
          </div>
          <StudentSidePanel
            locale={locale}
            sessions={[nextSession]}
            now={now}
            demo
          />
        </div>
      </div>
    </main>
  );
}
