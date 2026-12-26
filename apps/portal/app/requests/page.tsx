import { requireUser } from '@luminol/auth';
import { formatLocalizedDate, localizeHref } from '@luminol/localization';
import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { PortalHeader } from '../../components/portal-header';
import { getPortalRequestLocale } from '../../lib/request-locale';
import { getStudentEnquiryProgramme } from '../../lib/student-enquiry';
import {
  getStudentEnquiries,
  studentEnquiriesEnabled,
  studentEnquiryHistoryEnabled,
} from '../../lib/student-enquiry.server';
import { getWebsiteHref } from '../../lib/website-url';
import { submitStudentEnquiry } from './actions';
import styles from './requests.module.css';

const copy = {
  en: {
    title: 'My requests',
    intro: 'Keep track of enquiries sent from your student account.',
    subject: 'Request programme information',
    consent:
      'I agree that the academy may use my name and verified email to reply to this enquiry.',
    note: 'This asks the team for information; it does not reserve a place, confirm payment or unlock a course.',
    submit: 'Send request',
    browse: 'Explore programmes',
    account: 'My courses',
    site: 'Contact the academy',
    disabled:
      'Online requests in the student portal are not available yet. Use the academy website to contact the team.',
    empty: 'No requests submitted from your account yet.',
    saved:
      'Your request was saved for the academy. Await confirmation from the team.',
    unavailable:
      'Could not submit the request. Please try again later or contact the academy.',
    profile:
      'Add your name and verified email to your profile before submitting.',
    limit: 'Too many requests. Please try again later.',
    invalid: 'Please choose a valid programme and confirm consent.',
    profileLink: 'My profile',
    privacy: 'Privacy policy',
    received: 'Request received',
    queued: 'Saved — awaiting delivery to the academy',
    delayed: 'Delivery delayed — please contact the academy if urgent',
    review: 'Under review',
    contacted: 'Contacted',
    closed: 'Closed',
  },
  fr: {
    title: 'Mes demandes',
    intro: 'Suivez les demandes envoyées depuis votre compte étudiant.',
    subject: 'Demander des informations',
    consent:
      'J’accepte que l’académie utilise mon nom et mon e-mail vérifié pour répondre à cette demande.',
    note: 'Cette demande ne réserve pas de place, ne confirme pas de paiement et ne débloque pas de cours.',
    submit: 'Envoyer la demande',
    browse: 'Explorer les programmes',
    account: 'Mes cours',
    site: 'Contacter l’académie',
    disabled:
      'Les demandes depuis l’espace étudiant ne sont pas encore disponibles. Contactez l’équipe sur le site de l’académie.',
    empty: 'Aucune demande envoyée depuis votre compte.',
    saved:
      'Votre demande a été enregistrée pour l’académie. Attendez la confirmation de l’équipe.',
    unavailable:
      'Impossible d’envoyer la demande. Réessayez plus tard ou contactez l’académie.',
    profile:
      'Ajoutez votre nom et une adresse e-mail vérifiée dans votre profil.',
    limit: 'Trop de demandes. Réessayez plus tard.',
    invalid: 'Choisissez un programme valide et confirmez votre consentement.',
    profileLink: 'Mon profil',
    privacy: 'Politique de confidentialité',
    received: 'Demande reçue',
    queued: 'Enregistrée — en attente de transmission à l’académie',
    delayed: 'Transmission retardée — contactez l’académie si nécessaire',
    review: 'En cours d’examen',
    contacted: 'Contact établi',
    closed: 'Clôturée',
  },
  ar: {
    title: 'طلباتي',
    intro: 'تابع الاستفسارات المرسلة من حسابك الطلابي.',
    subject: 'طلب معلومات عن البرنامج',
    consent:
      'أوافق على استخدام الأكاديمية لاسمي وبريدي الإلكتروني الموثّق للرد على هذا الاستفسار.',
    note: 'هذا طلب معلومات فقط، ولا يحجز مقعدًا أو يؤكد الدفع أو يفتح أي دورة.',
    submit: 'إرسال الطلب',
    browse: 'استكشف البرامج',
    account: 'دوراتي',
    site: 'تواصل مع الأكاديمية',
    disabled:
      'إرسال الطلبات من فضاء الطالب غير متاح بعد. تواصل مع الفريق عبر موقع الأكاديمية.',
    empty: 'لم ترسل أي طلبات من حسابك بعد.',
    saved: 'تم حفظ طلبك لدى الأكاديمية. انتظر تأكيد الفريق.',
    unavailable: 'تعذّر إرسال الطلب. حاول لاحقًا أو تواصل مع الأكاديمية.',
    profile: 'أضف اسمك وبريدك الإلكتروني الموثّق إلى ملفك قبل الإرسال.',
    limit: 'عدد الطلبات كبير. حاول لاحقًا.',
    invalid: 'اختر برنامجًا صالحًا وأكد موافقتك.',
    profileLink: 'ملفي الشخصي',
    privacy: 'سياسة الخصوصية',
    received: 'تم استلام الطلب',
    queued: 'تم الحفظ — بانتظار الإرسال إلى الأكاديمية',
    delayed: 'تأخر الإرسال — تواصل مع الأكاديمية إذا كان الأمر عاجلاً',
    review: 'قيد المراجعة',
    contacted: 'تم التواصل',
    closed: 'مغلق',
  },
} as const;

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{
    programme?: string | string[];
    result?: string | string[];
    receipt?: string | string[];
  }>;
}) {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const query = await searchParams;
  const t = copy[locale];
  const programme =
    typeof query.programme === 'string'
      ? getStudentEnquiryProgramme(query.programme, locale)
      : null;
  const student = user.roles.some(({ role }) => role.key === 'student');
  const enabled = student && studentEnquiriesEnabled();
  const historyEnabled = student && studentEnquiryHistoryEnabled();
  const rows = historyEnabled ? await getStudentEnquiries(user.id) : [];
  // A URL flag must never be treated as evidence of registration: the page
  // displays a saved request notice only when an owned row exists.
  const result = typeof query.result === 'string' ? query.result : '';
  const message =
    result === 'saved' &&
    typeof query.receipt === 'string' &&
    rows.some((row) => row.id === query.receipt)
      ? t.saved
      : result === 'profile'
        ? t.profile
        : result === 'limit'
          ? t.limit
          : result === 'invalid'
            ? t.invalid
            : result === 'unavailable'
              ? t.unavailable
              : null;
  const statuses = {
    NEW: t.received,
    IN_REVIEW: t.review,
    CONTACTED: t.contacted,
    CLOSED: t.closed,
    SPAM: t.closed,
  };
  return (
    <main>
      <PortalHeader />
      <section
        className={styles.shell}
        aria-labelledby="student-requests-title"
      >
        <header className={styles.heading}>
          <p className="eyebrow">Luminol Academy</p>
          <h1 id="student-requests-title">{t.title}</h1>
          <p>{t.intro}</p>
        </header>
        {message ? (
          <p role="status" className={styles.notice}>
            {message}{' '}
            {result === 'profile' ? (
              <Link href={localizeHref(locale, '/account')}>
                {t.profileLink}
              </Link>
            ) : null}
          </p>
        ) : null}
        {!enabled ? (
          <section className={styles.card}>
            <p>{t.disabled}</p>
            <a
              className={styles.action}
              href={getWebsiteHref(locale, '/contact')}
            >
              {t.site}
            </a>
          </section>
        ) : (
          <>
            {programme ? (
              <section className={styles.card}>
                <h2>{t.subject}</h2>
                <h3>{programme.title}</h3>
                <p>{t.note}</p>
                <form action={submitStudentEnquiry} className={styles.form}>
                  <input type="hidden" name="slug" value={programme.slug} />
                  <input
                    type="hidden"
                    name="operationId"
                    value={randomUUID()}
                  />
                  <label>
                    <input
                      required
                      type="checkbox"
                      name="consent"
                      value="yes"
                    />
                    <span>
                      {t.consent}{' '}
                      <a href={getWebsiteHref(locale, '/privacy')}>
                        {t.privacy}
                      </a>
                    </span>
                  </label>
                  <button type="submit" className={styles.action}>
                    {t.submit}
                  </button>
                </form>
              </section>
            ) : null}
          </>
        )}
        {historyEnabled ? (
          <>
            {rows.length ? (
              <div className={styles.list}>
                {rows.map((row) => (
                  <article key={row.id} className={styles.card}>
                    <h3>{row.programmeTitleSnapshot ?? row.programmeSlug}</h3>
                    <p>
                      {row.status === 'NEW' &&
                      row.deliveryStatus !== 'DELIVERED'
                        ? row.deliveryStatus === 'NEEDS_REVIEW'
                          ? t.delayed
                          : t.queued
                        : statuses[row.status]}{' '}
                      ·{' '}
                      <time dateTime={row.createdAt.toISOString()}>
                        {formatLocalizedDate(row.createdAt, locale)}
                      </time>
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <p>{t.empty}</p>
            )}
          </>
        ) : null}
        <nav className={styles.nav}>
          <Link href={localizeHref(locale, '/catalogue')}>{t.browse}</Link>
          <Link href={localizeHref(locale, '/courses')}>{t.account}</Link>
        </nav>
      </section>
    </main>
  );
}
