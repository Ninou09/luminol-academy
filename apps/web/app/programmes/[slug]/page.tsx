import { CuratedMedia } from '../../../components/curated-media';
import { getCuratedProgrammeMedia } from '../../../lib/curated-media';
import {
  getProgrammeSupplementalPhoto,
  getActAudiencePhoto,
  supplementalProgrammePhotoCredit,
} from '../../../lib/programme-supplemental-photos';
import { illustrativePhotoCredit } from '../../../lib/people-photos';
import { AcademyLogo } from '../../../components/academy-logo';
import { ProgrammeEmblem } from '../../../components/programme-emblem';
import {
  getProgrammeEditorialPhotos,
  programmeEditorialPhotoCredit,
  type ProgrammePhotoSlot,
} from '../../../lib/programme-editorial-photos';
import {
  getProgrammeVisual,
  programmeVisualCopy,
} from '../../../lib/programme-visuals';
import { HistoryPreference } from '../../../components/reading-history';
import { discoverCopy } from '../../../lib/discover-copy';
import {
  buildLanguageAlternates,
  getOpenGraphLocale,
  localizeHref,
  localizePathname,
  type Locale,
} from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';

import { ActHexaflex } from '../../../components/act-hexaflex';
import { ArchiveGallery } from '../../../components/archive-gallery';
import { academyArchive } from '../../../lib/academy-archive';
import { ProgrammeEnquiryCard } from '../../../components/programme-enquiry-card';
import { ProgrammePhotoMotion } from '../../../components/programme-photo-motion';
import { NativeWaitlistDialog } from '../../../components/native-waitlist-dialog';
import {
  nativeProgrammeInterestEnabled,
  isNativeWaitlistOpen,
} from '../../../lib/native-waitlist.server';
import { getPublicEvents } from '../../../lib/public-events';
import { nativeWaitlistSlug } from '../../../lib/native-waitlist';
import { getPublicCopy } from '../../../lib/public-localization';
import { getProgrammeCover } from '../../../lib/programme-covers';
import {
  canonicalReviewedProgrammeSlug,
  getReviewedProgrammeOutline,
  reviewedProgrammePath,
  type ReviewedProgrammeOutline,
  shortTermProgramme,
} from '../../../lib/reviewed-programme-outlines';
import { getOutlineVariants } from '../../../lib/catalogue-facts';
import { founderPath, founderTeachingLanguageCopy } from '../../../lib/founder';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import { buildProgrammeContactHref } from '../../../lib/programme-contact';
import {
  getPublicProgrammeBySlug,
  normalizePublicProgrammeSlug,
} from '../../../lib/programme-detail';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammeDetailContent,
  localizeProgrammePublicCopy,
  localizeProgrammeWaitlistLabel,
} from '../../../lib/programme-presentation';
import { getRequestLocale } from '../../../lib/request-locale';
import {
  buildSanityProgrammeImageUrl,
  type CmsProgrammeLanguage,
} from '../../../lib/sanity';
import { getSchools } from '../../../lib/schools';
import {
  catalogueDate,
  publishedCohortDate,
  teachingHours,
} from '../../../lib/catalogue-facts';
import {
  comparisonHref,
  shortlistCopy,
} from '../../../lib/comparison-selection';
import { getSocialPreviewImage } from '../../../lib/social-preview-metadata';
import {
  buildCourseJsonLd,
  serializeJsonLd,
} from '../../../lib/structured-data';
import styles from './page.module.css';

const ACT_SLUG = 'acceptance-commitment-therapy-act';

const ACT_INTRO = {
  en: 'Explore how Acceptance and Commitment Therapy helps people respond more flexibly to difficult thoughts and feelings and take action guided by their values. This training introduces the model and exercises used in psychological practice.',
  fr: 'Découvrez comment la thérapie d’acceptation et d’engagement aide à réagir avec plus de souplesse aux pensées et émotions difficiles et à agir selon ses valeurs. Cette formation présente le modèle et des exercices utilisés en pratique psychologique.',
  ar: 'تعرّف على كيفية استخدام العلاج بالتقبّل والالتزام للتعامل بمرونة مع الأفكار والمشاعر الصعبة واتخاذ خطوات تنسجم مع القيم الشخصية. يقدّم التكوين النموذج وتمارين تُستخدم في الممارسة النفسية.',
} as const satisfies Record<Locale, string>;

const DETAIL_COPY = {
  en: {
    catalogue: 'Programmes',
    eyebrow: 'Published programme',
    featured: 'Featured',
    overview: 'Programme overview',
    outcomes: 'Learning outcomes',
    audience: 'Who this programme is for',
    facts: 'Programme information',
    school: 'School',
    status: 'Status',
    delivery: 'Delivery',
    languages: 'Languages',
    unspecified: 'Ask Luminol',
    back: 'Back to programmes',
    exploreSchool: 'Explore this school',
    ask: 'Ask Luminol',
    waitlistNextEyebrow: 'Next cohort',
    waitlistNextTitle: 'Interested in the next ACT cohort?',
    waitlistNextBody:
      'Register your interest with Luminol. The team can share the schedule and enrolment details once they are confirmed.',
    nextEyebrow: 'Your next step',
    nextTitle: 'Want to know whether this programme fits your goal?',
    nextBody:
      'Share what you want to achieve and the Luminol team can guide you toward the right next step.',
    unavailableTitle: 'Programme unavailable',
  },
  fr: {
    catalogue: 'Programmes',
    eyebrow: 'Programme publié',
    featured: 'À la une',
    overview: 'Présentation du programme',
    outcomes: 'Objectifs d’apprentissage',
    audience: 'À qui s’adresse ce programme',
    facts: 'Informations sur le programme',
    school: 'École',
    status: 'Statut',
    delivery: 'Format',
    languages: 'Langues',
    unspecified: 'Contacter Luminol',
    back: 'Retour aux programmes',
    exploreSchool: 'Découvrir cette école',
    ask: 'Contacter Luminol',
    waitlistNextEyebrow: 'Prochaine cohorte',
    waitlistNextTitle: 'Intéressé par la prochaine cohorte ACT ?',
    waitlistNextBody:
      'Signalez votre intérêt à Luminol. L’équipe pourra vous communiquer les dates et les modalités d’inscription dès leur confirmation.',
    nextEyebrow: 'Votre prochaine étape',
    nextTitle:
      'Vous souhaitez savoir si ce programme correspond à votre objectif ?',
    nextBody:
      'Partagez votre objectif et l’équipe Luminol pourra vous orienter vers la prochaine étape la plus adaptée.',
    unavailableTitle: 'Programme indisponible',
  },
  ar: {
    catalogue: 'البرامج',
    eyebrow: 'برنامج منشور',
    featured: 'برنامج مميز',
    overview: 'نظرة عامة على البرنامج',
    outcomes: 'مخرجات التعلم',
    audience: 'لمن صُمم هذا البرنامج',
    facts: 'معلومات البرنامج',
    school: 'المدرسة',
    status: 'الحالة',
    delivery: 'نمط التقديم',
    languages: 'لغات التقديم',
    unspecified: 'اسأل لومينول',
    back: 'العودة إلى البرامج',
    exploreSchool: 'استكشف هذه المدرسة',
    ask: 'اسأل لومينول',
    waitlistNextEyebrow: 'الفوج القادم',
    waitlistNextTitle: 'هل أنت مهتم بالفوج القادم لدورة ACT؟',
    waitlistNextBody:
      'سجّل اهتمامك لدى لومينول. يمكن للفريق إبلاغك بالمواعيد وتفاصيل التسجيل بعد تأكيدها.',
    nextEyebrow: 'خطوتك التالية',
    nextTitle: 'هل تريد معرفة ما إذا كان هذا البرنامج يناسب هدفك؟',
    nextBody:
      'شاركنا ما تريد تحقيقه، وسيساعدك فريق لومينول على تحديد الخطوة التالية الأنسب.',
    unavailableTitle: 'البرنامج غير متاح',
  },
} as const satisfies Record<Locale, Record<string, string>>;

const LANGUAGE_NAMES = {
  en: { ar: 'Arabic', fr: 'French', en: 'English' },
  fr: { ar: 'Arabe', fr: 'Français', en: 'Anglais' },
  ar: { ar: 'العربية', fr: 'الفرنسية', en: 'الإنجليزية' },
} as const satisfies Record<Locale, Record<CmsProgrammeLanguage, string>>;

type ProgrammeDetailPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const detailEditorialCopy = {
  en: {
    eventTitle: 'Academy training listing',
    eventHistory:
      'The academy has listed this training. Its detailed syllabus has not yet been published.',
    learningFocus: 'Learning focus',
    discussionPrompt: 'Questions to ask the team',
    pendingSyllabus: 'Published syllabus not yet available',
    feeLabel: 'Fee information',
    paidTraining: 'Paid training · amount to confirm',

    status: 'Availability to confirm',
    modules: 'What you will study',
    benefits: 'Learning resources',
    instructor: 'Course instructor',
    title: 'Published course outline',
    history:
      'Based on the original academy syllabus. The next cohort, current conditions and eligibility must be confirmed by our team.',
    resources:
      'The original outline describes the following learning resources; ask the team what is included in the next cohort.',
    audienceUnknown: 'Contact the academy to check the entry requirements.',
    programmeTitle: 'Programme information',
    format: 'Formats in the original outline',
    date: 'Next cohort',
    dateValue: 'To be confirmed',
    durationUnknown: 'Duration to be confirmed',
    fees: 'How much does the programme cost?',
    schedule: 'When is the next session?',
    reserve: 'Does submitting an enquiry reserve a place?',
    feesAnswer:
      'The academy will confirm the applicable fee and payment terms before registration.',
    scheduleAnswer:
      'Ask the team to confirm the next cohort, location and format.',
    reserveAnswer:
      'No. The team will review your enquiry and explain the next steps before registration. No payment is requested here.',
    faq: 'Before you apply',
    related: 'Explore related programmes',
    interestLabel: 'Request information',
    waitlistLabel: 'Join the waitlist',
  },
  fr: {
    eventTitle: 'Formation annoncée par l’académie',
    eventHistory:
      'L’académie a annoncé cette formation. Le programme détaillé n’a pas encore été publié.',
    learningFocus: 'Objectif pédagogique',
    discussionPrompt: 'Questions à poser à l’équipe',
    pendingSyllabus: 'Programme détaillé non encore publié',
    feeLabel: 'Informations tarifaires',
    paidTraining: 'Formation payante · montant à confirmer',

    status: 'Disponibilité à confirmer',
    modules: 'Ce que vous allez étudier',
    benefits: 'Ressources pédagogiques',
    instructor: 'Intervenante',
    title: 'Plan de formation publié',
    history:
      'D’après le programme initial de l’académie. La prochaine cohorte, les conditions actuelles et les critères d’admission doivent être confirmés par notre équipe.',
    resources:
      'Le programme initial mentionne les ressources suivantes ; vérifiez auprès de l’équipe ce qui est inclus dans la prochaine cohorte.',
    audienceUnknown:
      'Contactez l’académie pour connaître les conditions d’admission.',
    programmeTitle: 'Informations sur le programme',
    format: 'Modalités du programme initial',
    date: 'Prochaine cohorte',
    dateValue: 'À confirmer',
    durationUnknown: 'Durée à confirmer',
    fees: 'Quel est le tarif de la formation ?',
    schedule: 'Quand aura lieu la prochaine session ?',
    reserve: 'Une demande réserve-t-elle une place ?',
    feesAnswer:
      'L’académie confirmera le tarif et les modalités de paiement avant l’inscription.',
    scheduleAnswer:
      'Vérifiez la prochaine cohorte, le lieu et la modalité auprès de l’équipe.',
    reserveAnswer:
      'Non. L’équipe examinera votre demande et vous expliquera les étapes avant l’inscription. Aucun paiement n’est demandé ici.',
    faq: 'Avant votre demande',
    related: 'Découvrir les formations associées',
    interestLabel: 'Demander des informations',
    waitlistLabel: 'Rejoindre la liste d’attente',
  },
  ar: {
    eventTitle: 'تكوين معلَن من الأكاديمية',
    eventHistory:
      'أعلنت الأكاديمية عن هذا التكوين، ولم تنشر محاوره التفصيلية بعد.',
    learningFocus: 'محور التعلّم',
    discussionPrompt: 'أسئلة لطرحها على الفريق',
    pendingSyllabus: 'المحاور التفصيلية غير منشورة بعد',
    feeLabel: 'معلومات الرسوم',
    paidTraining: 'تكوين مدفوع · المبلغ بحاجة إلى تأكيد',

    status: 'التوفّر بحاجة إلى تأكيد',
    modules: 'ماذا ستدرس؟',
    benefits: 'الموارد التعليمية',
    instructor: 'مقدّمة التكوين',
    title: 'محاور البرنامج المنشورة',
    history:
      'استنادًا إلى المنهج الأصلي المنشور للأكاديمية. يؤكّد فريقنا موعد الفوج القادم والشروط الحالية ومعايير الالتحاق.',
    resources:
      'تذكر المحاور الأصلية الموارد التعليمية التالية؛ اسأل الفريق عمّا يشمله الفوج القادم.',
    audienceUnknown: 'تواصل مع الأكاديمية لمعرفة شروط الالتحاق.',
    programmeTitle: 'معلومات البرنامج',
    format: 'صيغ التقديم في المنهج الأصلي',
    date: 'الفوج القادم',
    dateValue: 'يُحدّد لاحقًا',
    durationUnknown: 'المدة بحاجة إلى تأكيد',
    fees: 'ما رسوم التكوين؟',
    schedule: 'متى تُعقد الدورة القادمة؟',
    reserve: 'هل يحجز إرسال الاستفسار مقعدًا؟',
    feesAnswer: 'تؤكّد الأكاديمية الرسوم وشروط الدفع قبل التسجيل.',
    scheduleAnswer: 'اسأل الفريق عن موعد الفوج القادم ومكانه وصيغة التقديم.',
    reserveAnswer:
      'لا. يراجع الفريق طلبك ويوضح خطوات التسجيل قبل تأكيده. لا يُطلب أي دفع هنا.',
    faq: 'قبل تقديم طلبك',
    related: 'اكتشف البرامج ذات الصلة',
    interestLabel: 'اطلب معلومات',
    waitlistLabel: 'انضم إلى قائمة الانتظار',
  },
} as const;

const schoolCodes = {
  psychology: 'PSYCHOLOGY',
  languages: 'LANGUAGES',
  training: 'TRAINING',
} as const;

function canonicalProgrammeRouteSlug(slug: string) {
  const normalized = normalizePublicProgrammeSlug(slug);
  return normalized ? canonicalReviewedProgrammeSlug(normalized) : null;
}

async function getDetailSources(canonical: string) {
  const reviewed =
    getReviewedProgrammeOutline(canonical) ??
    (canonical === nativeWaitlistSlug ? shortTermProgramme : undefined);
  // Editorial course descriptions exist independently of CMS enrollment status.
  // Submission verification still uses the strict CMS-specific path.
  const programme = await getPublicProgrammeBySlug(canonical, false, !reviewed);
  return { reviewed, programme };
}

function DialogueAction({
  locale,
  title,
  slug,
  school,
  published,
  waitlist,
}: {
  locale: Locale;
  title: string;
  slug: string;
  school: keyof typeof schoolCodes;
  published: boolean;
  waitlist: boolean;
}) {
  const useReviewedOutline = !published && slug !== ACT_SLUG;
  const href = `${buildProgrammeContactHref(locale, slug)}&intake=programme${useReviewedOutline ? '&source=reviewed-outline' : ''}#contact-form`;
  const copy = detailEditorialCopy[locale];
  return (
    <NativeWaitlistDialog
      locale={locale}
      copy={getPublicCopy(locale).form}
      className={styles.enquiryAction}
      label={waitlist ? copy.waitlistLabel : copy.interestLabel}
      title={title}
      href={href}
      preview={
        (!published && !useReviewedOutline) || !nativeProgrammeInterestEnabled()
      }
      programme={{
        slug,
        school: schoolCodes[school],
        source: useReviewedOutline ? 'reviewed-outline' : 'published-programme',
      }}
      intent={waitlist ? 'waitlist' : 'interest'}
    />
  );
}

function RelatedProgrammes({
  locale,
  reviewed,
}: {
  locale: Locale;
  reviewed: ReviewedProgrammeOutline;
}) {
  const related = reviewed.relatedSlugs.flatMap((slug) => {
    const entry = getReviewedProgrammeOutline(slug);
    return entry ? [entry] : [];
  });
  return related.length ? (
    <section
      className={styles.related}
      aria-labelledby="related-programmes-title"
    >
      <h2 id="related-programmes-title" className={styles.editorialTitle}>
        {detailEditorialCopy[locale].related}
      </h2>
      <ul>
        {related.map((entry) => (
          <li key={entry.slug}>
            <Link
              href={localizeHref(locale, reviewedProgrammePath(entry.slug))}
            >
              {entry.title[locale]}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </Link>
            <p>{entry.summary[locale]}</p>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
}

function ReviewedSyllabus({
  locale,
  reviewed,
  includeOriginalFacts,
  hasSeparateArchive = false,
}: {
  locale: Locale;
  reviewed: ReviewedProgrammeOutline;
  includeOriginalFacts: boolean;
  hasSeparateArchive?: boolean;
}) {
  const text = detailEditorialCopy[locale];
  const copy = DETAIL_COPY[locale];
  const variants = getOutlineVariants(reviewed.slug, locale);
  const gallery = getProgrammeEditorialPhotos(reviewed.slug);
  const extraPhoto = getProgrammeSupplementalPhoto(reviewed.slug);
  const reusedPhoto = [
    'child-psychology-diagnosis-intervention',
    'learning-difficulties-parents-teachers',
  ].includes(reviewed.slug)
    ? getCuratedProgrammeMedia(reviewed.slug)[0]
    : undefined;
  const gapPhoto =
    reviewed.slug === ACT_SLUG && !includeOriginalFacts
      ? undefined
      : (extraPhoto ?? reusedPhoto);
  return (
    <div
      className={styles.syllabus}
      data-reviewed-syllabus
      data-programme-photo-layout={gallery?.layout}
      data-course-content={
        reviewed.modules[locale].length === 0 ? 'brief' : 'outline'
      }
      data-course-facts={includeOriginalFacts || undefined}
      data-course-specific={reviewed.slug}
    >
      {reviewed.learningFocus ? (
        <div
          className={styles.editorialRow}
          data-editorial-chapter="focus"
          data-photo-position={gallery?.positions.lead}
        >
          <section
            className={styles.focusEditorial}
            aria-labelledby="learning-focus-title"
          >
            <div className={styles.contextEmblem} data-programme-photo-reveal>
              <ProgrammeEmblem slug={reviewed.slug} />
              <span aria-hidden="true" />
            </div>
            <p className={styles.sectionLabel}>
              {reviewed.sourceKind === 'academy-event'
                ? text.eventTitle
                : text.title}
            </p>
            <h2 id="learning-focus-title">{text.learningFocus}</h2>
            <p>{reviewed.learningFocus[locale]}</p>
            <p className={styles.sourceNote}>
              {reviewed.sourceKind === 'academy-event'
                ? text.eventHistory
                : text.history}
            </p>
            {gallery ? (
              <p
                id="programme-editorial-photo-credit"
                className={styles.accessibleMediaNote}
                data-programme-media-note
              >
                {programmeVisualCopy[locale].disclosure}
                {hasSeparateArchive
                  ? ` ${programmeVisualCopy[locale].archiveNote}`
                  : null}
              </p>
            ) : null}
          </section>
          <ProgrammeEditorialFrame
            slug={reviewed.slug}
            locale={locale}
            slot="lead"
          />
        </div>
      ) : null}
      <div
        className={styles.editorialRow}
        data-editorial-chapter="syllabus"
        data-photo-position={gallery?.positions.detail}
        data-module-density={
          reviewed.modules[locale].length >= 7 ? 'dense' : 'regular'
        }
      >
        <div className={styles.editorialCompanion}>
          <section
            className={styles.detailCard}
            aria-labelledby="syllabus-modules-title"
            data-programme-detail-region="syllabus"
          >
            <h2 id="syllabus-modules-title">{text.modules}</h2>
            {reviewed.instructorHref === founderPath ? (
              <p data-founder-teaching-languages>
                {founderTeachingLanguageCopy[locale].answer}{' '}
                {founderTeachingLanguageCopy[locale].cohort}
              </p>
            ) : null}
            {reviewed.modules[locale].length > 0 ? (
              <ul>
                {reviewed.modules[locale].map((module) => (
                  <li key={module} dir="auto">
                    {module}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{text.pendingSyllabus}</p>
            )}
          </section>
          {includeOriginalFacts && reviewed.benefits[locale].length > 0 ? (
            <div className={styles.learningResources}>
              <h3>{text.benefits}</h3>
              <p>{text.resources}</p>
              <ul>
                {reviewed.benefits[locale].map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {gapPhoto ? (
            <SupplementalProgrammeFrame
              photo={gapPhoto}
              locale={locale}
              reused={Boolean(reusedPhoto)}
            />
          ) : null}
        </div>
        <div className={styles.editorialCompanion} data-editorial-detail-visual>
          <ProgrammeEditorialFrame
            slug={reviewed.slug}
            locale={locale}
            slot="detail"
          />
          {includeOriginalFacts ? (
            <section
              className={styles.facts}
              aria-labelledby="reviewed-facts-title"
              data-programme-detail-region="facts"
            >
              <h2 id="reviewed-facts-title" className={styles.sectionLabel}>
                {text.programmeTitle}
              </h2>
              <dl>
                <div>
                  <dt>{text.instructor}</dt>
                  <dd>
                    {reviewed.instructorHref ? (
                      <Link
                        href={localizeHref(locale, reviewed.instructorHref)}
                      >
                        {reviewed.instructor[locale]}
                      </Link>
                    ) : (
                      reviewed.instructor[locale]
                    )}
                  </dd>
                </div>
                <div>
                  <dt>
                    {reviewed.sourceKind === 'academy-event'
                      ? copy.delivery
                      : text.format}
                  </dt>
                  <dd>
                    {variants.length
                      ? variants
                          .map(({ label, duration }) =>
                            [label, duration].filter(Boolean).join(' · '),
                          )
                          .join(' / ')
                      : copy.unspecified}
                  </dd>
                </div>
                <div>
                  <dt>{text.date}</dt>
                  <dd>{text.dateValue}</dd>
                </div>
                {reviewed.paid ? (
                  <div>
                    <dt>{text.feeLabel}</dt>
                    <dd>{text.paidTraining}</dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}
          {includeOriginalFacts ? (
            <section
              className={styles.detailCard}
              aria-labelledby="syllabus-audience-title"
            >
              <h2 id="syllabus-audience-title">{copy.audience}</h2>
              {reviewed.audience[locale].length > 0 ? (
                <ul>
                  {reviewed.audience[locale].map((audience) => (
                    <li key={audience}>{audience}</li>
                  ))}
                </ul>
              ) : (
                <p>{text.audienceUnknown}</p>
              )}
            </section>
          ) : null}
        </div>
      </div>
      <ProgrammePracticeContext
        locale={locale}
        slug={reviewed.slug}
        focus={reviewed.discussionPrompt?.[locale]}
      />
    </div>
  );
}

function ProgrammeFaq({ locale }: { locale: Locale }) {
  const text = detailEditorialCopy[locale];
  return (
    <section
      className={styles.programmeFaq}
      aria-labelledby="programme-faq-title"
    >
      <h2 id="programme-faq-title" className={styles.editorialTitle}>
        {text.faq}
      </h2>
      {[
        [text.fees, text.feesAnswer],
        [text.schedule, text.scheduleAnswer],
        [text.reserve, text.reserveAnswer],
      ].map(([question, answer]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}

const practiceGalleryCopy = {
  en: {
    title: 'The subject in context',
    intro:
      'Ask the academy to confirm the exercises and teaching arrangements included in this programme.',
  },
  fr: {
    title: 'Le sujet en contexte',
    intro:
      'L’académie peut vous préciser les exercices et les modalités de cette formation.',
  },
  ar: {
    title: 'الموضوع في سياقه',
    intro:
      'اسأل الأكاديمية عن التمارين وترتيبات التكوين المدرجة في هذا البرنامج.',
  },
} as const;

// Each of the approved images lives beside the relevant course content.
// These are editorial examples; their source and unchanged crop remain recorded.
function SupplementalProgrammeFrame({
  photo,
  locale,
  reused = false,
  placement,
}: {
  photo: NonNullable<ReturnType<typeof getProgrammeSupplementalPhoto>>;
  locale: Locale;
  reused?: boolean;
  placement?: 'act-audience';
}) {
  return (
    <figure
      className={styles.supplementalPhoto}
      data-programme-supplemental-photo
      data-supplemental-placement={placement}
      data-programme-photo-reveal
      data-photo-origin="ai-assisted"
      data-media-source={
        reused
          ? illustrativePhotoCredit.source
          : supplementalProgrammePhotoCredit.source
      }
      data-media-license={
        reused
          ? illustrativePhotoCredit.license
          : supplementalProgrammePhotoCredit.license
      }
      data-media-crop={
        reused ? 'full-frame' : supplementalProgrammePhotoCredit.crop
      }
    >
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt[locale]}
        quality={90}
        sizes="(max-width: 820px) 90vw, (max-width: 1400px) 47vw, 680px"
      />
    </figure>
  );
}

function closingPhotos(slug: string) {
  const photos = getCuratedProgrammeMedia(slug);
  return [
    'child-psychology-diagnosis-intervention',
    'learning-difficulties-parents-teachers',
  ].includes(slug)
    ? photos.slice(1)
    : photos;
}

function ProgrammeEditorialFrame({
  slug,
  locale,
  slot,
}: {
  slug: string;
  locale: Locale;
  slot: ProgrammePhotoSlot;
}) {
  const photo = getProgrammeEditorialPhotos(slug)?.photos.find(
    (entry) => entry.slot === slot,
  );
  if (!photo) return null;
  return (
    <figure
      className={styles.editorialPhoto}
      data-editorial-frame
      data-programme-photo-slot={slot}
      data-programme-photo-reveal
      data-photo-origin="ai-assisted"
      data-media-source={programmeEditorialPhotoCredit.source}
      data-media-license={programmeEditorialPhotoCredit.license}
      data-media-crop={programmeEditorialPhotoCredit.crop}
      aria-describedby="programme-editorial-photo-credit"
    >
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt[locale]}
        quality={90}
        sizes="(max-width: 760px) 90vw, (max-width: 1400px) 47vw, 680px"
      />
    </figure>
  );
}

function ProgrammePracticeContext({
  locale,
  slug,
  focus,
}: {
  locale: Locale;
  slug: string;
  focus?: string | undefined;
}) {
  if (!getProgrammeVisual(slug)) return null;
  const copy = practiceGalleryCopy[locale];
  const gallery = getProgrammeEditorialPhotos(slug);
  return (
    <section
      className={styles.editorialRow}
      aria-labelledby="programme-context-title"
      data-programme-practice-gallery
      data-editorial-chapter="context"
      data-photo-position={gallery?.positions.practice}
    >
      <div className={styles.focusEditorial}>
        <div className={styles.contextEmblem} data-programme-photo-reveal>
          <ProgrammeEmblem slug={slug} />
          <span aria-hidden="true" />
        </div>
        <p className={styles.sectionLabel}>
          {programmeVisualCopy[locale].original}
        </p>
        <h2 id="programme-context-title">{copy.title}</h2>
        {focus ? <p>{focus}</p> : null}
        <p className={styles.galleryNote}>{copy.intro}</p>
        <ProgrammeJourney locale={locale} />
      </div>
      <ProgrammeEditorialFrame slug={slug} locale={locale} slot="practice" />
    </section>
  );
}

function ProgrammeThematicArt({ slug }: { slug: string }) {
  const visual = getProgrammeVisual(slug);
  if (!visual) return null;
  return (
    <figure
      className={styles.thematicArt}
      data-programme-thematic-art
      data-programme-photo-reveal={slug === ACT_SLUG || undefined}
      data-media-source="AI-generated conceptual still life"
      data-media-license="Luminol Academy site illustration"
      data-media-crop="center-center"
    >
      <Image
        src={visual.src}
        alt=""
        width={1200}
        height={800}
        priority
        sizes="(max-width: 760px) 90vw, 46vw"
      />
      <figcaption className={styles.artCaption}>
        <AcademyLogo className={styles.artLogo ?? ''} />
      </figcaption>
    </figure>
  );
}

const programmeNavigationCopy = {
  en: {
    label: 'On this programme',
    outline: 'Course outline',
    context: 'Learning context',
    faq: 'Before you apply',
  },
  fr: {
    label: 'Dans ce programme',
    outline: 'Plan de formation',
    context: 'Contexte pédagogique',
    faq: 'Avant votre demande',
  },
  ar: {
    label: 'في هذا البرنامج',
    outline: 'محاور التكوين',
    context: 'سياق التعلّم',
    faq: 'قبل إرسال الطلب',
  },
} as const;

function ProgrammeChapterNav({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  if (!getProgrammeVisual(slug)) return null;
  const copy = programmeNavigationCopy[locale];
  const chapters = [
    ['programme-outline', copy.outline],
    ['programme-context-title', copy.context],
    ['programme-faq-title', copy.faq],
  ] as const;
  return (
    <nav
      className={styles.chapterNav}
      aria-label={copy.label}
      data-programme-chapters
    >
      <span className={styles.chapterIdentity}>
        <ProgrammeEmblem slug={slug} />
        <span>{copy.label}</span>
      </span>
      <ol>
        {chapters.map(([id, label], index) => (
          <li key={id}>
            <a href={'#' + id}>
              <span className={styles.chapterNumber} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span>{label}</span>
              <span className={styles.chapterArrow} aria-hidden="true">
                ↓
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ProgrammeJourney({ locale }: { locale: Locale }) {
  const copy = programmeVisualCopy[locale];
  return (
    <section
      className={styles.journey}
      aria-labelledby="programme-journey-title"
    >
      <h2 id="programme-journey-title">{copy.next}</h2>
      <ol>
        {[copy.step1, copy.step2, copy.step3].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>{copy.note}</p>
    </section>
  );
}

async function ReviewedProgrammePage({
  locale,
  reviewed,
}: {
  locale: Locale;
  reviewed: ReviewedProgrammeOutline;
}) {
  const text = detailEditorialCopy[locale];
  const copy = DETAIL_COPY[locale];
  const isShortTerm = reviewed.slug === nativeWaitlistSlug;
  const schoolSlug = isShortTerm ? 'training' : 'psychology';
  const school = getSchools(locale)[schoolSlug];
  const currentEvent = isShortTerm
    ? (await getPublicEvents()).find(isNativeWaitlistOpen)
    : undefined;
  const nextAction = (
    <DialogueAction
      locale={locale}
      title={reviewed.title[locale]}
      slug={reviewed.slug}
      school={schoolSlug}
      published={false}
      waitlist={false}
    />
  );
  const pathname = reviewedProgrammePath(reviewed.slug);
  const href = localizeHref(locale, pathname);
  const jsonLd = buildCourseJsonLd({
    name: reviewed.title[locale],
    description: reviewed.summary[locale],
    href,
    languages: [],
  });
  const variants = getOutlineVariants(reviewed.slug, locale);
  return (
    <>
      <SiteHeader
        locationDetail={[
          { href: '/programmes', label: copy.catalogue },
          { href: `/schools/${schoolSlug}`, label: school.name },
          { href: pathname, label: reviewed.title[locale] },
        ]}
      />
      <script
        type="application/ld+json"
        data-course-jsonld
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <main
        data-edition="programmes-slug"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-editorial-surface
        data-reviewed-programme
        data-act-programme={reviewed.slug === ACT_SLUG || undefined}
        data-programme-theme={getProgrammeVisual(reviewed.slug)?.theme}
      >
        <ProgrammePhotoMotion slug={reviewed.slug} />
        <section
          className={styles.hero}
          aria-labelledby="programme-detail-title"
          data-programme-detail-region="hero"
        >
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className="eyebrow">
                {reviewed.sourceKind === 'academy-event'
                  ? text.eventTitle
                  : text.title}
              </p>
              <h1
                id="programme-detail-title"
                data-editorial-heading="hero"
                dir="auto"
              >
                {reviewed.title[locale]}
              </h1>
              <div className={styles.heroDivider} aria-hidden="true">
                <span />
              </div>
              <p className={styles.summary} dir="auto">
                {reviewed.summary[locale]}
              </p>
              <ul className={styles.meta} aria-label={copy.facts}>
                <li>{school.name}</li>
                <li>
                  {isShortTerm && currentEvent
                    ? text.waitlistLabel
                    : text.status}
                </li>
                {reviewed.paid ? <li>{text.paidTraining}</li> : null}
                {variants.map(({ mode, label, duration }) => (
                  <li key={mode}>
                    {[label, duration].filter(Boolean).join(' · ')}
                  </li>
                ))}
              </ul>
              <div className={styles.actions}>
                {nextAction}
                <ButtonLink
                  href={localizeHref(locale, `/schools/${schoolSlug}#programs`)}
                  variant="secondary"
                >
                  {copy.exploreSchool}
                </ButtonLink>
                <ButtonLink
                  href={comparisonHref(locale, [reviewed.slug])}
                  variant="secondary"
                >
                  {shortlistCopy[locale].compare}
                </ButtonLink>
              </div>
            </div>
            <div
              className={styles.heroAside}
              data-act-cover={reviewed.slug === ACT_SLUG || undefined}
            >
              <ProgrammeThematicArt slug={reviewed.slug} />
            </div>
          </div>
        </section>
        <ProgrammeChapterNav locale={locale} slug={reviewed.slug} />
        {reviewed.slug === ACT_SLUG ? <ActHexaflex locale={locale} /> : null}
        <div className={styles.historyRow}>
          <HistoryPreference locale={locale} current={'p:' + reviewed.slug} />
        </div>
        <section id="programme-outline" className={styles.content}>
          <div className={styles.contentInner}>
            <ReviewedSyllabus
              locale={locale}
              reviewed={reviewed}
              includeOriginalFacts
            />
            <CuratedMedia
              photos={closingPhotos(reviewed.slug)}
              wideSingle={true}
              programmeFinish={[
                'family-counselor-course',
                'child-psychology-diagnosis-intervention',
                'effective-parenting-program',
                'learning-difficulties-parents-teachers',
              ].includes(reviewed.slug)}
              locale={locale}
              existingProvenanceId={
                getProgrammeEditorialPhotos(reviewed.slug)
                  ? 'programme-editorial-photo-credit'
                  : undefined
              }
            />
            <div className={styles.courseClosing}>
              <ProgrammeFaq locale={locale} />
              <RelatedProgrammes locale={locale} reviewed={reviewed} />
            </div>
          </div>
        </section>
        <section
          className={styles.footerCta}
          aria-labelledby="programme-next-title"
          data-programme-detail-region="next-step"
        >
          <p className={styles.sectionLabel}>{copy.nextEyebrow}</p>
          <h2 id="programme-next-title">{copy.nextTitle}</h2>
          <p>{copy.nextBody}</p>
          <div className={styles.footerActions}>
            {nextAction}
            <ButtonLink
              href={localizeHref(locale, '/programmes')}
              variant="secondary"
            >
              {copy.back}
            </ButtonLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

const actSearchTitles = {
  en: 'Acceptance and Commitment Therapy (ACT) Training',
  fr: 'Formation à la thérapie d’acceptation et d’engagement (ACT)',
  ar: 'تكوين في العلاج بالقبول والالتزام (ACT)',
} as const;

export async function generateMetadata({
  params,
}: ProgrammeDetailPageProps): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const canonical = canonicalProgrammeRouteSlug(slug);
  const { reviewed, programme } = canonical
    ? await getDetailSources(canonical)
    : { reviewed: undefined, programme: null };
  const copy = DETAIL_COPY[locale];

  if (!canonical || (!programme && !reviewed)) {
    return {
      title: copy.unavailableTitle,
      robots: { index: false, follow: false },
    };
  }

  const publicCopy = programme
    ? localizeProgrammePublicCopy(locale, programme)
    : { title: reviewed!.title[locale], summary: reviewed!.summary[locale] };
  const summary =
    programme?.slug.current === ACT_SLUG
      ? ACT_INTRO[locale]
      : publicCopy.summary;
  const title =
    canonical === ACT_SLUG ? actSearchTitles[locale] : publicCopy.title;
  const pathname = reviewedProgrammePath(canonical);
  const route = localizePathname(locale, pathname);
  const isWaitlist = Boolean(
    programme && isProgrammeWaitlist(programme.slug.current),
  );
  const reviewedCover = reviewed ? getProgrammeCover(canonical) : null;
  const socialImage =
    !isWaitlist && programme?.image
      ? {
          url: buildSanityProgrammeImageUrl(programme.image),
          width: 1200,
          height: 675,
          alt: programme.image.alt,
        }
      : reviewedCover
        ? {
            url: reviewedCover.src,
            width: reviewedCover.width,
            height: reviewedCover.height,
            alt: reviewedCover.alt[locale],
          }
        : getSocialPreviewImage(locale);

  return {
    title,
    description: summary,
    alternates: {
      canonical: route,
      languages: buildLanguageAlternates(pathname),
    },
    openGraph: {
      title,
      description: summary,
      siteName: 'Luminol Academy',
      locale: getOpenGraphLocale(locale),
      type: 'website',
      url: route,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: summary,
      images: [socialImage],
    },
  };
}

export default async function ProgrammeDetailPage({
  params,
  searchParams,
}: ProgrammeDetailPageProps) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const canonicalSlug = canonicalProgrammeRouteSlug(slug);
  if (!canonicalSlug) notFound();
  if (canonicalSlug !== slug) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries((await searchParams) ?? {})) {
      if (typeof value === 'string') query.append(key, value);
      else for (const item of value ?? []) query.append(key, item);
    }
    const pathname = localizeHref(locale, reviewedProgrammePath(canonicalSlug));
    permanentRedirect(query.size ? `${pathname}?${query}` : pathname);
  }
  const { reviewed, programme } = await getDetailSources(canonicalSlug);
  if (!programme) {
    if (reviewed)
      return <ReviewedProgrammePage locale={locale} reviewed={reviewed} />;
    notFound();
  }

  const copy = DETAIL_COPY[locale];
  const publicCopy = localizeProgrammePublicCopy(locale, programme);
  const schools = getSchools(locale);
  const school = schools[programme.school];
  const isWaitlist = isProgrammeWaitlist(programme.slug.current);
  const isAct = programme.slug.current === ACT_SLUG;
  const summary = isAct ? ACT_INTRO[locale] : publicCopy.summary;
  const enquiryCard = (
    <ProgrammeEnquiryCard
      locale={locale}
      programmeSlug={programme.slug.current}
    />
  );
  const waitlistLabel = isWaitlist
    ? localizeProgrammeWaitlistLabel(locale)
    : null;
  const guide = programme.courseGuide?.[locale];
  const guideLabels = {
    en: ['Instructor', 'Entry requirements', 'Try an activity'],
    ar: ['المدرّس', 'متطلبات الالتحاق', 'جرّب نشاطًا'],
    fr: ['Intervenant', 'Prérequis', 'Essayer une activité'],
  }[locale];
  const localizedDetail = localizeProgrammeDetailContent(locale, programme);
  const bodyParagraphs = isWaitlist
    ? []
    : localizedDetail.bodyText
        .split(/\n+/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
  const languageNames = isWaitlist
    ? []
    : programme.languages.map((language) => LANGUAGE_NAMES[locale][language]);
  const cohortDate = publishedCohortDate(programme.confirmedStartDate);
  const deliveryLabel = isWaitlist
    ? null
    : localizeProgrammeDelivery(locale, programme.delivery);
  const programmePathname = `/programmes/${programme.slug.current}`;
  const localizedProgrammeHref = localizeHref(locale, programmePathname);
  const courseJsonLd = buildCourseJsonLd({
    name: publicCopy.title,
    description: summary,
    href: localizedProgrammeHref,
    languages: isWaitlist ? [] : programme.languages,
    ...(!isWaitlist && programme.image
      ? { image: buildSanityProgrammeImageUrl(programme.image) }
      : {}),
  });

  return (
    <>
      <SiteHeader
        locationDetail={[
          { href: '/programmes', label: copy.catalogue },
          { href: `/schools/${programme.school}`, label: school.name },
          { href: programmePathname, label: publicCopy.title },
        ]}
      />
      <script
        type="application/ld+json"
        data-course-jsonld
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(courseJsonLd) }}
      />
      <main
        data-edition="programmes-slug"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-editorial-surface
        data-act-programme={isAct || undefined}
        data-programme-theme={getProgrammeVisual(programme.slug.current)?.theme}
      >
        <ProgrammePhotoMotion slug={programme.slug.current} />
        <section
          className={styles.hero}
          aria-labelledby="programme-detail-title"
          data-programme-detail-region="hero"
        >
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className="eyebrow">{waitlistLabel ?? copy.eyebrow}</p>
              <h1
                id="programme-detail-title"
                data-editorial-heading="hero"
                dir="auto"
              >
                {publicCopy.title}
              </h1>
              <div className={styles.heroDivider} aria-hidden="true">
                <span />
              </div>
              <p className={styles.summary} dir="auto">
                {summary}
              </p>

              <ul className={styles.meta} aria-label={copy.facts}>
                <li>{school.name}</li>
                {programme.featured && !isAct ? <li>{copy.featured}</li> : null}
                {waitlistLabel && !isAct ? <li>{waitlistLabel}</li> : null}
                {deliveryLabel ? <li>{deliveryLabel}</li> : null}
                {!isWaitlist && programme.durationHours ? (
                  <li>{teachingHours(locale, programme.durationHours)}</li>
                ) : null}
                {!isWaitlist && cohortDate ? (
                  <li>
                    <time dateTime={cohortDate}>
                      {catalogueDate(locale, cohortDate)}
                    </time>
                  </li>
                ) : null}
                {languageNames.map((language) => (
                  <li key={language}>{language}</li>
                ))}
              </ul>

              <div className={styles.actions}>
                <DialogueAction
                  locale={locale}
                  title={publicCopy.title}
                  slug={programme.slug.current}
                  school={programme.school}
                  published
                  waitlist={isWaitlist}
                />
                <ButtonLink
                  href={localizeHref(
                    locale,
                    `/schools/${programme.school}#programs`,
                  )}
                  variant="secondary"
                >
                  {copy.exploreSchool}
                </ButtonLink>
                <ButtonLink
                  href={comparisonHref(locale, [programme.slug.current])}
                  variant="secondary"
                >
                  {shortlistCopy[locale].compare}
                </ButtonLink>
              </div>
            </div>

            <div
              className={styles.heroAside}
              data-act-cover={isAct || undefined}
            >
              <ProgrammeThematicArt slug={programme.slug.current} />
              {!getProgrammeVisual(programme.slug.current) &&
              !isWaitlist &&
              programme.image ? (
                <figure
                  className={styles.mediaFrame}
                  data-programme-photo-reveal
                >
                  <Image
                    src={buildSanityProgrammeImageUrl(programme.image)}
                    alt={programme.image.alt}
                    width={1200}
                    height={675}
                    priority
                    sizes="(max-width: 900px) 100vw, 46vw"
                  />
                </figure>
              ) : null}
              {!isAct ? enquiryCard : null}
            </div>
          </div>
        </section>

        {reviewed && (
          <ProgrammeChapterNav locale={locale} slug={reviewed.slug} />
        )}
        {programme.slug.current.startsWith('acceptance-commitment-therapy') ? (
          <>
            <ActHexaflex locale={locale} />
            <p className={isAct ? styles.actWorksheet : 'study-path'}>
              <a
                href={localizeHref(
                  locale,
                  '/psy-library/visual-resources?resource=w02',
                )}
              >
                {
                  {
                    en: 'Choose one value and a small action for today. Open the worksheet',
                    fr: 'Choisissez une valeur et un petit geste pour aujourd’hui. Ouvrir la fiche',
                    ar: 'اختر قيمة واحدة وخطوة صغيرة لهذا اليوم. افتح ورقة العمل',
                  }[locale]
                }{' '}
                ↗
              </a>
            </p>
          </>
        ) : null}
        {programme.slug.current ===
          'child-psychology-diagnosis-intervention' && (
          <ArchiveGallery
            id="child-psychology-gallery"
            title={
              {
                en: 'Child psychology in practice',
                fr: 'La psychologie de l’enfant en pratique',
                ar: 'علم نفس الطفل في الممارسة',
              }[locale]
            }
            locale={locale}
            photos={[
              academyArchive.founderTeaching,
              academyArchive.patterns,
              academyArchive.painting,
            ]}
          />
        )}

        {!isWaitlist &&
          (bodyParagraphs.length > 0 ||
            localizedDetail.outcomes.length > 0) && (
            <p className={styles.practiceLink}>
              <Link href="#programme-outline">
                {discoverCopy[locale].practice}
              </Link>
            </p>
          )}
        <div className={styles.historyRow}>
          <HistoryPreference
            locale={locale}
            current={'p:' + programme.slug.current}
          />
        </div>
        <section id="programme-outline" className={styles.content}>
          <div className={styles.contentInner}>
            {bodyParagraphs.length > 0 ? (
              <section
                className={styles.overview}
                aria-labelledby="programme-overview-title"
                data-programme-detail-region="overview"
              >
                <h2
                  id="programme-overview-title"
                  className={styles.sectionLabel}
                >
                  {copy.overview}
                </h2>
                <div className={styles.bodyText}>
                  {bodyParagraphs.map((paragraph, index) => (
                    <p key={`${programme._id}-body-${index}`} dir="auto">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ) : null}

            {localizedDetail.outcomes.length > 0 ||
            localizedDetail.audience.length > 0 ? (
              <div className={styles.detailGrid}>
                {localizedDetail.outcomes.length > 0 ? (
                  <section
                    className={styles.detailCard}
                    aria-labelledby="programme-outcomes-title"
                    data-programme-detail-region="outcomes"
                  >
                    <h2 id="programme-outcomes-title">{copy.outcomes}</h2>
                    <ul>
                      {localizedDetail.outcomes.map((outcome) => (
                        <li key={outcome} dir="auto">
                          {outcome}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {localizedDetail.audience.length > 0 ? (
                  <section
                    className={styles.detailCard}
                    aria-labelledby="programme-audience-title"
                    data-programme-detail-region="audience"
                  >
                    <h2 id="programme-audience-title">{copy.audience}</h2>
                    <ul>
                      {localizedDetail.audience.map((audience) => (
                        <li key={audience} dir="auto">
                          {audience}
                        </li>
                      ))}
                    </ul>
                    {isAct ? (
                      <SupplementalProgrammeFrame
                        photo={getActAudiencePhoto()}
                        locale={locale}
                        placement="act-audience"
                      />
                    ) : null}
                  </section>
                ) : null}
              </div>
            ) : null}

            {guide &&
              [guide.instructor, guide.requirements, guide.exercise].map(
                (value, index) =>
                  value ? (
                    <details key={index} className={styles.detailCard}>
                      <summary style={{ cursor: 'pointer' }}>
                        {guideLabels[index]}
                      </summary>
                      <p dir="auto">{value}</p>
                    </details>
                  ) : null,
              )}
            <div className={isAct ? styles.actNext : undefined}>
              <section
                className={styles.facts}
                aria-labelledby="programme-facts-title"
                data-programme-detail-region="facts"
              >
                <h2
                  id="programme-facts-title"
                  className={styles.sectionLabel}
                  data-no-split
                >
                  {copy.facts}
                </h2>
                <dl>
                  <div>
                    <dt>{copy.school}</dt>
                    <dd>{school.name}</dd>
                  </div>
                  {isWaitlist ? (
                    <div>
                      <dt>{copy.status}</dt>
                      <dd>{waitlistLabel}</dd>
                    </div>
                  ) : (
                    <>
                      <div>
                        <dt>{copy.delivery}</dt>
                        <dd dir="auto">{deliveryLabel ?? copy.unspecified}</dd>
                      </div>
                      <div>
                        <dt>{copy.languages}</dt>
                        <dd>
                          {languageNames.length > 0
                            ? languageNames.join(' · ')
                            : copy.unspecified}
                        </dd>
                      </div>
                    </>
                  )}
                </dl>
                {isAct && getProgrammeSupplementalPhoto(ACT_SLUG) ? (
                  <SupplementalProgrammeFrame
                    photo={getProgrammeSupplementalPhoto(ACT_SLUG)!}
                    locale={locale}
                  />
                ) : null}
              </section>
              {isAct ? enquiryCard : null}
            </div>
            {reviewed && (
              <>
                <ReviewedSyllabus
                  locale={locale}
                  reviewed={reviewed}
                  includeOriginalFacts={false}
                  hasSeparateArchive={
                    programme.slug.current ===
                    'child-psychology-diagnosis-intervention'
                  }
                />
                <CuratedMedia
                  photos={closingPhotos(reviewed.slug)}
                  wideSingle={true}
                  programmeFinish={[
                    'family-counselor-course',
                    'child-psychology-diagnosis-intervention',
                    'effective-parenting-program',
                    'learning-difficulties-parents-teachers',
                  ].includes(reviewed.slug)}
                  locale={locale}
                  existingProvenanceId={
                    getProgrammeEditorialPhotos(reviewed.slug)
                      ? 'programme-editorial-photo-credit'
                      : undefined
                  }
                />
                <div className={styles.courseClosing}>
                  <ProgrammeFaq locale={locale} />
                  <RelatedProgrammes locale={locale} reviewed={reviewed} />
                </div>
              </>
            )}
          </div>
        </section>

        {!isAct && (
          <section
            className={styles.footerCta}
            aria-labelledby="programme-next-title"
            data-programme-detail-region="next-step"
          >
            <p className={styles.sectionLabel}>
              {isWaitlist ? copy.waitlistNextEyebrow : copy.nextEyebrow}
            </p>
            <h2 id="programme-next-title">
              {isWaitlist ? copy.waitlistNextTitle : copy.nextTitle}
            </h2>
            <p>{isWaitlist ? copy.waitlistNextBody : copy.nextBody}</p>
            <div className={styles.footerActions}>
              <DialogueAction
                locale={locale}
                title={publicCopy.title}
                slug={programme.slug.current}
                school={programme.school}
                published
                waitlist={isWaitlist}
              />
              <ButtonLink
                href={localizeHref(locale, '/programmes')}
                variant="secondary"
              >
                {copy.back}
              </ButtonLink>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
