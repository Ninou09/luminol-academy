import { requireUser } from '@luminol/auth';
import { formatLocalizedDate, localizeHref } from '@luminol/localization';
import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { getStudentCatalogue } from '../../lib/catalogue';
import { PortalHeader } from '../../components/portal-header';
import { getPortalRequestLocale } from '../../lib/request-locale';
import {
  consultationRequestSlug,
  getStudentRequestSubject,
  studentEnquiryOperation,
} from '../../lib/student-enquiry';
import {
  getStudentEnquiries,
  studentEnquiriesEnabled,
  studentEnquiryHistoryEnabled,
} from '../../lib/student-enquiry.server';
import { getStudentRequestPresentation } from '../../lib/student-request-presentation';
import { getWebsiteHref } from '../../lib/website-url';
import { submitStudentEnquiry } from './actions';
import styles from './requests.module.css';

const copy = {
  en: {
    title: 'My requests',
    choose: 'Start a new request',
    chooseNote:
      'Choose a programme or consultation. Requests sent as a guest are saved separately; contact the academy to verify them. Do not send the same request twice.',
    chooseProgramme: 'Select a programme',
    continue: 'Continue',
    intro:
      'Keep track of programme and consultation requests from your account.',
    subject: 'Request programme information',
    consultation: 'Request a consultation',
    consultationNote:
      'The academy will contact you to agree on a time. This is not a confirmed appointment or emergency service. Please do not include personal or medical details.',
    consent:
      'I agree that the academy may use my name and verified email to reply to this enquiry.',
    note: 'This asks the team for information; it does not reserve a place, confirm payment or unlock a course.',
    submit: 'Send request',
    browse: 'Explore programmes',
    account: 'My courses',
    site: 'Contact the academy',
    disabled:
      'Online requests in the student portal are not available yet. Use the academy website to contact the team.',
    empty:
      'No requests submitted from your account yet. Requests submitted without signing in are saved separately.',
    historyTitle: 'Request history',
    saved: 'Saved in your account. Check its delivery status below.',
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
    deliveryUnknown: 'Delivery not confirmed',
    guidance: {
      queued: 'Saved. A reply is only possible after delivery.',
      delayed: 'Contact the academy directly if you need an answer.',
      deliveryUnknown: 'Contact the academy to confirm receipt.',
      received: 'Wait for the academy to contact you.',
      review: 'Wait for confirmation of the next steps.',
      contacted: 'Follow the instructions received or contact the academy.',
      closed: 'Contact the academy if you still need help.',
    },
    historyNote:
      'These are enquiry updates only. They do not confirm payment, reserve a place, confirm an appointment or give access to a course.',
  },
  fr: {
    title: 'Mes demandes',
    choose: 'Nouvelle demande',
    chooseNote:
      'Choisissez un programme ou une consultation. Les demandes sans compte sont enregistrées séparément ; contactez l’académie pour les vérifier. N’envoyez pas deux fois la même demande.',
    chooseProgramme: 'Choisir un programme',
    continue: 'Continuer',
    intro: 'Suivez vos demandes de programme et de consultation.',
    subject: 'Demander des informations',
    consultation: 'Demander une consultation',
    consultationNote:
      'L’académie vous contactera pour convenir d’un rendez-vous. Ce n’est ni un rendez-vous confirmé ni un service d’urgence. Ne communiquez pas de détails personnels ou médicaux.',
    consent:
      'J’accepte que l’académie utilise mon nom et mon e-mail vérifié pour répondre à cette demande.',
    note: 'Cette demande ne réserve pas de place, ne confirme pas de paiement et ne débloque pas de cours.',
    submit: 'Envoyer la demande',
    browse: 'Explorer les programmes',
    account: 'Mes cours',
    site: 'Contacter l’académie',
    disabled:
      'Les demandes depuis l’espace étudiant ne sont pas encore disponibles. Contactez l’équipe sur le site de l’académie.',
    empty:
      'Aucune demande envoyée depuis votre compte. Les demandes envoyées sans connexion sont enregistrées séparément.',
    historyTitle: 'Historique des demandes',
    saved: 'Demande enregistrée. Consultez son état de transmission.',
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
    deliveryUnknown: 'Transmission non confirmée',
    guidance: {
      queued: 'Demande enregistrée. Attendez sa transmission.',
      delayed: 'Contactez directement l’académie si nécessaire.',
      deliveryUnknown: 'Contactez l’académie pour confirmer la réception.',
      received: 'Attendez que l’académie vous contacte.',
      review: 'Attendez la confirmation des prochaines étapes.',
      contacted: 'Suivez les instructions reçues ou contactez l’académie.',
      closed: 'Contactez l’académie si vous avez encore besoin d’aide.',
    },
    historyNote:
      'Ces statuts concernent uniquement votre demande. Ils ne confirment ni paiement, ni place, ni rendez-vous, ni accès à un cours.',
  },
  ar: {
    title: 'طلباتي',
    choose: 'ابدأ طلبًا جديدًا',
    chooseNote:
      'اختر برنامجًا أو استشارة. تُحفظ الطلبات المرسلة دون حساب بشكل منفصل؛ تواصل مع الأكاديمية للتحقق منها. لا ترسل الطلب نفسه مرتين.',
    chooseProgramme: 'اختر برنامجًا',
    continue: 'متابعة',
    intro: 'تابع طلبات البرامج والاستشارات من حسابك الطلابي.',
    subject: 'طلب معلومات عن البرنامج',
    consultation: 'طلب استشارة',
    consultationNote:
      'ستتواصل معك الأكاديمية لتحديد موعد. هذا ليس موعدًا مؤكدًا ولا خدمة طوارئ. يُرجى عدم إرسال تفاصيل شخصية أو طبية.',
    consent:
      'أوافق على استخدام الأكاديمية لاسمي وبريدي الإلكتروني الموثّق للرد على هذا الاستفسار.',
    note: 'هذا طلب معلومات فقط، ولا يحجز مقعدًا أو يؤكد الدفع أو يفتح أي دورة.',
    submit: 'إرسال الطلب',
    browse: 'استكشف البرامج',
    account: 'دوراتي',
    site: 'تواصل مع الأكاديمية',
    disabled:
      'إرسال الطلبات من فضاء الطالب غير متاح بعد. تواصل مع الفريق عبر موقع الأكاديمية.',
    empty:
      'لم ترسل أي طلبات من حسابك بعد. تُحفظ الطلبات المرسلة دون تسجيل الدخول بشكل منفصل.',
    historyTitle: 'سجل الطلبات',
    saved: 'تم حفظ طلبك في حسابك. تابع حالة إرساله أدناه.',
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
    deliveryUnknown: 'لم يُؤكَّد الإرسال',
    guidance: {
      queued: 'تم حفظ طلبك. انتظر وصوله إلى الأكاديمية.',
      delayed: 'تواصل مباشرةً مع الأكاديمية إذا كنت بحاجة إلى رد.',
      deliveryUnknown: 'تواصل مع الأكاديمية للتأكد من استلام الطلب.',
      received: 'انتظر تواصل الأكاديمية معك.',
      review: 'انتظر تأكيد الخطوات التالية من الفريق.',
      contacted: 'اتبع التعليمات أو تواصل مع الأكاديمية.',
      closed: 'تواصل مع الأكاديمية إذا كنت بحاجة إلى المساعدة.',
    },
    historyNote:
      'هذه تحديثات لحالة الطلب فقط، ولا تؤكد الدفع ولا حجز مقعد أو موعد ولا تمنحك حق الوصول إلى دورة.',
  },
} as const;

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{
    programme?: string | string[];
    result?: string | string[];
    receipt?: string | string[];
    operation?: string | string[];
  }>;
}) {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const query = await searchParams;
  const t = copy[locale];
  const programme =
    typeof query.programme === 'string'
      ? getStudentRequestSubject(query.programme, locale)
      : null;
  const student = user.roles.some(({ role }) => role.key === 'student');
  const enabled = student && studentEnquiriesEnabled();
  const historyEnabled = student && studentEnquiryHistoryEnabled();
  const requestProgrammes = getStudentCatalogue(locale).programmes.filter(
    (entry) => entry.sourceKind === 'published-outline',
  );
  const rows = historyEnabled ? await getStudentEnquiries(user.id) : [];
  // A URL flag must never be treated as evidence of registration: the page
  // displays a saved request notice only when an owned row exists.
  const result = typeof query.result === 'string' ? query.result : '';
  const retryOperation =
    ['unavailable', 'profile', 'limit'].includes(result) && programme
      ? studentEnquiryOperation(query.operation)
      : null;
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
              href={getWebsiteHref(
                locale,
                programme?.consultation ? '/consultations' : '/contact',
              )}
            >
              {t.site}
            </a>
          </section>
        ) : (
          <>
            {programme ? (
              <section className={styles.card}>
                <h2>{programme.consultation ? t.consultation : t.subject}</h2>
                {!programme.consultation ? (
                  <h3 dir="auto">{programme.title}</h3>
                ) : null}
                <p>{programme.consultation ? t.consultationNote : t.note}</p>
                <form action={submitStudentEnquiry} className={styles.form}>
                  <input type="hidden" name="slug" value={programme.slug} />
                  <input
                    type="hidden"
                    name="operationId"
                    value={retryOperation ?? randomUUID()}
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
            ) : (
              <section className={styles.card}>
                <h2>{t.choose}</h2>
                <p>{t.chooseNote}</p>
                <form
                  method="get"
                  action={localizeHref(locale, '/requests')}
                  className={styles.form}
                >
                  <label htmlFor="request-programme">{t.chooseProgramme}</label>
                  <select
                    id="request-programme"
                    name="programme"
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      {t.chooseProgramme}
                    </option>
                    <option value={consultationRequestSlug}>
                      {t.consultation}
                    </option>
                    {requestProgrammes.map((entry) => (
                      <option key={entry.slug} value={entry.slug}>
                        {entry.title}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className={styles.action}>
                    {t.continue}
                  </button>
                </form>
              </section>
            )}
          </>
        )}
        {historyEnabled ? (
          <section
            aria-labelledby="request-history-title"
            className={styles.list}
          >
            <h2 id="request-history-title">{t.historyTitle}</h2>
            <p>{t.historyNote}</p>
            {rows.length ? (
              <div className={styles.list}>
                {rows.map((row) => {
                  const state = getStudentRequestPresentation(row);
                  const showContact = [
                    'delayed',
                    'deliveryUnknown',
                    'closed',
                    'contacted',
                  ].includes(state);
                  return (
                    <article key={row.id} className={styles.card}>
                      <h3 dir="auto">
                        {row.programmeTitleSnapshot ??
                          row.programmeSlug ??
                          getStudentRequestSubject(
                            consultationRequestSlug,
                            locale,
                          )?.title}
                      </h3>
                      <p>
                        {t[state]} ·{' '}
                        <time dateTime={row.createdAt.toISOString()}>
                          {formatLocalizedDate(row.createdAt, locale)}
                        </time>
                      </p>
                      <p>{t.guidance[state]}</p>
                      {showContact ? (
                        <a
                          href={getWebsiteHref(
                            locale,
                            row.programmeSlug === null
                              ? '/consultations'
                              : '/contact',
                          )}
                        >
                          {t.site}
                        </a>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p>{t.empty}</p>
            )}
          </section>
        ) : null}
        <nav className={styles.nav}>
          <Link href={localizeHref(locale, '/catalogue')}>{t.browse}</Link>
          <a
            href={
              enabled
                ? localizeHref(locale, '/requests') +
                  '?programme=' +
                  consultationRequestSlug
                : getWebsiteHref(locale, '/consultations')
            }
          >
            {t.consultation}
          </a>
          <Link href={localizeHref(locale, '/courses')}>{t.account}</Link>
        </nav>
      </section>
    </main>
  );
}
