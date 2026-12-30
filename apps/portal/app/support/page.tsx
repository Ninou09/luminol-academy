import { requireUser } from '@luminol/auth';
import { localizeHref } from '@luminol/localization';
import { consultationRequestSlug } from '../../lib/student-enquiry';
import { studentEnquiriesEnabled } from '../../lib/student-enquiry.server';
import { PortalHeader } from '../../components/portal-header';
import { PortalPrivacyLinks } from '../../components/portal-privacy-links';
import { getPortalRequestLocale } from '../../lib/request-locale';
import { getWebsiteHref } from '../../lib/website-url';
const copy = {
  en: {
    title: 'Help & appointments',
    intro: 'How can the academy help you?',
    contact: 'Contact the academy',
    contactText:
      'For course access, payments and questions about your account.',
    consult: 'Request an appointment',
    consultText: 'For consultations, ask our team to confirm an appointment.',
  },
  fr: {
    title: 'Aide et rendez-vous',
    intro: 'Comment l’académie peut-elle vous aider ?',
    contact: 'Contacter l’académie',
    contactText:
      'Pour les accès aux cours, paiements et questions sur votre compte.',
    consult: 'Demander un rendez-vous',
    consultText:
      'Pour les consultations, demandez à notre équipe de confirmer un rendez-vous.',
  },
  ar: {
    title: 'المساعدة والمواعيد',
    intro: 'كيف يمكن للأكاديمية مساعدتك؟',
    contact: 'تواصل مع الأكاديمية',
    contactText: 'للوصول إلى الدورات والمدفوعات والأسئلة حول حسابك.',
    consult: 'اطلب موعدًا',
    consultText: 'للاستشارات، اطلب من فريقنا تأكيد الموعد.',
  },
} as const;
export default async function SupportPage() {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const t = copy[locale];
  const enabled =
    user.roles.some(({ role }) => role.key === 'student') &&
    studentEnquiriesEnabled();
  return (
    <main>
      <PortalHeader />
      <div className="dashboard-shell student-dashboard">
        <section className="dashboard-intro">
          <div>
            <h1>{t.title}</h1>
            <p>{t.intro}</p>
          </div>
        </section>
        <div className="course-grid">
          <article className="student-rail-card">
            <h2>{t.contact}</h2>
            <p>{t.contactText}</p>
            <a
              className="student-calendar-link"
              href={getWebsiteHref(locale, '/contact')}
            >
              {t.contact}
            </a>
          </article>
          <article className="student-rail-card">
            <h2>{t.consult}</h2>
            <p>{t.consultText}</p>
            <a
              className="student-calendar-link"
              href={
                enabled
                  ? localizeHref(locale, '/requests') +
                    '?programme=' +
                    consultationRequestSlug
                  : getWebsiteHref(locale, '/consultations')
              }
            >
              {t.consult}
            </a>
          </article>
        </div>
        <div className="student-rail-card portal-policy-card">
          <PortalPrivacyLinks locale={locale} />
        </div>
      </div>
    </main>
  );
}
