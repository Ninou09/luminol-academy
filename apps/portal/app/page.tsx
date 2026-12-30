import {
  requireUser,
  AuthorizationError,
  provisionAuthenticatedLearner,
  captureAuthenticatedLearnerRegistration,
} from '@luminol/auth';
import {
  formatLocalizedDate,
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';

import { StudentOverview } from '../components/student-overview';
import { StudentSidePanel } from '../components/student-side-panel';
import { dashboardOverviewCopy } from '../lib/dashboard-overview';
import { getLearnerSessionSchedule } from '../lib/learner-session-schedule.server';
import { PortalHeader } from '../components/portal-header';
import { getLearnerDashboard } from '../lib/dashboard.server';
import { isDashboardCertificateValid } from '../lib/dashboard';
import {
  getPortalCopy,
  getPortalStatusLabel,
} from '../lib/portal-localization';
import { getPortalArrow } from '../lib/portal-direction';
import { getPortalRequestLocale } from '../lib/request-locale';
import { setCertificateVisibility } from './certificates/actions';

import { getWebsiteHref, resolveWebsiteOrigin } from '../lib/website-url';

const dashboardExtras = {
  en: {
    enrolled: 'enrolled',
    certificatesEmpty:
      'Completed programme certificates will appear here automatically.',
    certificatePrivacy:
      'Certificates stay private unless you publish them. Publishing displays your synchronized name, programme, issue date and verification status on an unindexed public page. You can withdraw access at any time.',
    footer: 'Learning with lasting impact',
  },
  fr: {
    enrolled: 'inscrits',
    certificatesEmpty:
      'Les certificats des programmes terminés apparaîtront ici automatiquement.',
    certificatePrivacy:
      'Les certificats restent privés tant que vous ne les publiez pas. La publication affiche votre nom synchronisé, le programme, la date d’émission et le statut de vérification sur une page publique non indexée. Vous pouvez retirer cet accès à tout moment.',
    footer: 'Un apprentissage qui laisse une trace durable',
  },
  ar: {
    enrolled: 'مسجلون',
    certificatesEmpty: 'ستظهر شهادات البرامج المكتملة هنا تلقائياً.',
    certificatePrivacy:
      'تبقى الشهادات خاصة ما لم تنشرها. عند النشر يظهر اسمك المتزامن والبرنامج وتاريخ الإصدار وحالة التحقق في صفحة عامة غير مفهرسة، ويمكنك إيقاف الوصول في أي وقت.',
    footer: 'للتعلّم أثرٌ يدوم',
  },
} as const satisfies Record<
  Locale,
  {
    enrolled: string;
    certificatesEmpty: string;
    certificatePrivacy: string;
    footer: string;
  }
>;

export default async function Page() {
  const locale = await getPortalRequestLocale();
  let user: Awaited<ReturnType<typeof requireUser>>;
  try {
    user = await requireUser();
  } catch (error) {
    if (
      !(error instanceof AuthorizationError) ||
      error.message !== 'User account is not synchronized'
    )
      throw error;
    try {
      // Only after verified live-provider rollout; never grant a new role from
      // test credentials or from a failing/missing identity provider.
      if (
        process.env.LUMINOL_LEARNER_PROVISIONING_ENABLED !== '1' ||
        !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_live_')
      )
        throw error;
      user = await provisionAuthenticatedLearner();
    } catch {
      const copy = {
        en: [
          'Your account is being prepared',
          'We could not load your learner profile yet. Please try again or contact the academy.',
          'Try again',
          'Contact the academy',
        ],
        fr: [
          'Votre compte est en préparation',
          'Votre profil apprenant n’est pas encore accessible. Réessayez ou contactez l’académie.',
          'Réessayer',
          'Contacter l’académie',
        ],
        ar: [
          'حسابك قيد الإعداد',
          'لم نتمكن من تحميل ملفك التعليمي بعد. أعد المحاولة أو تواصل مع الأكاديمية.',
          'إعادة المحاولة',
          'تواصل مع الأكاديمية',
        ],
      }[locale];
      return (
        <main className="dashboard-shell">
          <section className="dashboard-section" aria-labelledby="sync-title">
            <div className="section-heading">
              <h1 id="sync-title">{copy[0]}</h1>
            </div>
            <p>{copy[1]}</p>
            <p>
              <a href={localizeHref(locale, '/')}>{copy[2]}</a> ·{' '}
              <a href={getWebsiteHref(locale, '/contact')}>{copy[3]}</a>
            </p>
          </section>
        </main>
      );
    }
  }
  // A transient registration projection failure must not block an existing
  // learner's courses. The next visit retries idempotently; no PII is logged.
  if (process.env.LUMINOL_PORTAL_REGISTRATION_SYNC_ENABLED === '1') {
    try {
      await captureAuthenticatedLearnerRegistration();
    } catch {
      console.error('portal_registration_projection_failed');
    }
  }
  const copy = getPortalCopy(locale).dashboard;
  const extras = dashboardExtras[locale];
  const now = new Date();
  const [dashboard, schedule] = await Promise.all([
    getLearnerDashboard(user.id, now),
    getLearnerSessionSchedule(now),
  ]);
  const overviewCopy = dashboardOverviewCopy[locale];
  const firstName = user.firstName?.trim();
  const websiteUrl = resolveWebsiteOrigin();
  const number = (value: number) => formatLocalizedNumber(value, locale);
  const date = (value: Date) => formatLocalizedDate(value, locale);

  return (
    <main>
      <PortalHeader />

      <div className="dashboard-shell student-dashboard">
        <section className="dashboard-intro" aria-labelledby="dashboard-title">
          <div>
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 id="dashboard-title">
              {copy.welcome}
              {firstName ? (
                <>
                  {', '}
                  <bdi dir="auto">{firstName}</bdi>
                </>
              ) : null}
              .
            </h1>
            <p>{copy.intro}</p>
          </div>
          <p className="today">
            <span>{copy.today}</span>
            {formatLocalizedDate(new Date(), locale, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </section>

        <div className="student-workspace-content">
          <div className="student-main-column">
            <StudentOverview locale={locale} dashboard={dashboard} now={now} />
            <section
              className="summary-grid student-compact-summary"
              aria-label={copy.eyebrow}
            >
              <article>
                <span>{copy.activeProgrammes}</span>
                <strong>{number(dashboard.summary.activeCourses)}</strong>
              </article>
              <article>
                <span>{copy.averageProgress}</span>
                <strong>{number(dashboard.summary.averageProgress)}%</strong>
              </article>
              <article>
                <span>{copy.completed}</span>
                <strong>{number(dashboard.summary.completedCourses)}</strong>
              </article>
              <article>
                <span>{copy.certificates}</span>
                <strong>{number(dashboard.summary.validCertificates)}</strong>
              </article>
            </section>

            <section
              className="dashboard-section"
              aria-labelledby="courses-title"
            >
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{copy.learning}</p>
                  <h2 id="courses-title">{copy.myProgrammes}</h2>
                </div>
                {dashboard.courses.length > 0 ? (
                  <span>
                    {number(dashboard.courses.length)} {extras.enrolled}
                  </span>
                ) : null}
              </div>

              <div className="student-dashboard-course-summary">
                <p>
                  {dashboard.courses.length > 0
                    ? overviewCopy.coursesSummary
                    : copy.emptyBody}
                </p>
                <Link
                  className="course-link"
                  href={localizeHref(
                    locale,
                    dashboard.courses.length ? '/courses' : '/catalogue',
                  )}
                >
                  {dashboard.courses.length
                    ? copy.myProgrammes
                    : copy.discoverProgrammes}
                  <span aria-hidden="true">
                    {getPortalArrow(locale, 'forward')}
                  </span>
                </Link>
              </div>
            </section>

            <section
              className="dashboard-section certificates-section"
              aria-labelledby="certificates-title"
            >
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{copy.achievements}</p>
                  <h2 id="certificates-title">{copy.certificates}</h2>
                </div>
              </div>

              {dashboard.certificates.length > 0 ? (
                <div className="certificate-list">
                  {dashboard.certificates.map((certificate) => (
                    <article key={certificate.id}>
                      <span className="certificate-seal" aria-hidden="true">
                        L
                      </span>
                      <div>
                        <h3 dir="auto">
                          <Link
                            href={localizeHref(
                              locale,
                              `/certificates/${certificate.id}`,
                            )}
                          >
                            {certificate.course.title}
                          </Link>
                        </h3>
                        <p>
                          {copy.issued} {date(certificate.issuedAt)}
                        </p>
                      </div>
                      <div className="certificate-verification">
                        <span>
                          {!isDashboardCertificateValid(certificate)
                            ? getPortalStatusLabel(
                                locale,
                                certificate.revokedAt
                                  ? 'REVOKED'
                                  : certificate.status,
                              )
                            : certificate.publiclyVisible
                              ? copy.publicVerification
                              : copy.privateVerification}
                        </span>
                        <code dir="ltr">{certificate.verificationId}</code>
                        <div className="certificate-actions">
                          {certificate.publiclyVisible &&
                          isDashboardCertificateValid(certificate) ? (
                            <a
                              href={new URL(
                                localizeHref(
                                  locale,
                                  `/certificates/${certificate.verificationId}`,
                                ),
                                websiteUrl,
                              ).toString()}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {copy.openVerification}
                            </a>
                          ) : null}
                          {isDashboardCertificateValid(certificate) ||
                          certificate.publiclyVisible ? (
                            <form action={setCertificateVisibility}>
                              <input
                                type="hidden"
                                name="certificateId"
                                value={certificate.id}
                              />
                              <input
                                type="hidden"
                                name="visibility"
                                value={
                                  certificate.publiclyVisible
                                    ? 'private'
                                    : 'public'
                                }
                              />
                              <button type="submit">
                                {certificate.publiclyVisible
                                  ? copy.makePrivate
                                  : copy.publishVerification}
                              </button>
                            </form>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="certificate-empty">{extras.certificatesEmpty}</p>
              )}
              {dashboard.certificates.length > 0 ? (
                <p className="certificate-privacy-note">
                  {extras.certificatePrivacy}
                </p>
              ) : null}
            </section>
          </div>
          <StudentSidePanel
            locale={locale}
            sessions={schedule.upcoming}
            now={now}
          />
        </div>
      </div>

      <footer>
        <span>© Luminol</span>
        <span>{extras.footer}</span>
      </footer>
    </main>
  );
}
