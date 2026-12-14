import { GoldWeave } from '../../../components/gold-weave';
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
import { notFound } from 'next/navigation';

import { ActHexaflex } from '../../../components/act-hexaflex';
import { ArchiveGallery } from '../../../components/archive-gallery';
import { academyArchive } from '../../../lib/academy-archive';
import {
  getProgrammeCover,
  programmeCoverCredit,
} from '../../../lib/programme-covers';
import {
  newEditorialPhotos,
  illustrativePhotoCredit,
} from '../../../lib/people-photos';
import { ProgrammeEnquiryCard } from '../../../components/programme-enquiry-card';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import { buildProgrammeContactHref } from '../../../lib/programme-contact';
import { getPublicProgrammeBySlug } from '../../../lib/programme-detail';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammeDetailContent,
  localizeProgrammePublicCopy,
  localizeProgrammeWaitlistAction,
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
  buildBreadcrumbJsonLd,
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
};

const actSearchTitles = {
  en: 'Acceptance and Commitment Therapy (ACT) Training',
  fr: 'Formation à la thérapie d’acceptation et d’engagement (ACT)',
  ar: 'تكوين في العلاج بالقبول والالتزام (ACT)',
} as const;

export async function generateMetadata({
  params,
}: ProgrammeDetailPageProps): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const programme = await getPublicProgrammeBySlug(slug);
  const copy = DETAIL_COPY[locale];

  if (!programme) {
    return {
      title: copy.unavailableTitle,
      robots: { index: false, follow: false },
    };
  }

  const publicCopy = localizeProgrammePublicCopy(locale, programme);
  const summary =
    programme.slug.current === ACT_SLUG
      ? ACT_INTRO[locale]
      : publicCopy.summary;
  const title =
    programme.slug.current === ACT_SLUG
      ? actSearchTitles[locale]
      : publicCopy.title;
  const pathname = `/programmes/${programme.slug.current}`;
  const route = localizePathname(locale, pathname);
  const isWaitlist = isProgrammeWaitlist(programme.slug.current);
  const socialImage =
    !isWaitlist && programme.image
      ? {
          url: buildSanityProgrammeImageUrl(programme.image),
          width: 1200,
          height: 675,
          alt: programme.image.alt,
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
}: ProgrammeDetailPageProps) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const programme = await getPublicProgrammeBySlug(slug);
  if (!programme) notFound();

  const copy = DETAIL_COPY[locale];
  const publicCopy = localizeProgrammePublicCopy(locale, programme);
  const schools = getSchools(locale);
  const school = schools[programme.school];
  const isWaitlist = isProgrammeWaitlist(programme.slug.current);
  const isAct = programme.slug.current === ACT_SLUG;
  const actCover = isAct ? getProgrammeCover(ACT_SLUG) : null;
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
  const primaryActionLabel = isWaitlist
    ? localizeProgrammeWaitlistAction(locale)
    : copy.ask;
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
  const contactHref = buildProgrammeContactHref(locale, programme.slug.current);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    {
      name: copy.catalogue,
      href: localizeHref(locale, '/programmes'),
    },
    {
      name: school.name,
      href: localizeHref(locale, `/schools/${programme.school}`),
    },
    {
      name: publicCopy.title,
      href: localizedProgrammeHref,
    },
  ]);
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
      <SiteHeader />
      <script
        type="application/ld+json"
        data-breadcrumb-jsonld
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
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
      >
        <section
          className={styles.hero}
          aria-labelledby="programme-detail-title"
          data-programme-detail-region="hero"
        >
          <nav className={styles.breadcrumbs} aria-label={copy.catalogue}>
            <Link href={localizeHref(locale, '/programmes')}>
              {copy.catalogue}
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={localizeHref(
                locale,
                `/schools/${programme.school}#programs`,
              )}
            >
              {school.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" dir="auto">
              {publicCopy.title}
            </span>
          </nav>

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
              <GoldWeave form="arc" />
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
                <ButtonLink
                  href={contactHref}
                  data-public-action="Programme enquiry opened"
                >
                  {primaryActionLabel}
                </ButtonLink>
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

            <div className={styles.heroAside}>
              {!isAct && !isWaitlist && programme.image ? (
                <figure className={styles.mediaFrame}>
                  <Image
                    src={buildSanityProgrammeImageUrl(programme.image)}
                    alt={programme.image.alt}
                    width={1200}
                    height={675}
                    priority
                    sizes="(max-width: 900px) 100vw, 46vw"
                  />
                </figure>
              ) : programme.slug.current.startsWith(
                  'acceptance-commitment-therapy',
                ) ? (
                <figure
                  className={`${styles.mediaFrame} ${styles.coverPhoto}`}
                  data-editorial-frame
                  data-media-source={
                    actCover
                      ? programmeCoverCredit.source
                      : illustrativePhotoCredit.source
                  }
                  data-media-license={
                    actCover
                      ? programmeCoverCredit.license
                      : illustrativePhotoCredit.license
                  }
                  data-media-crop="center-center"
                >
                  <Image
                    src={(actCover ?? newEditorialPhotos.actExercise).src}
                    alt={
                      (actCover ?? newEditorialPhotos.actExercise).alt[locale]
                    }
                    width={(actCover ?? newEditorialPhotos.actExercise).width}
                    height={(actCover ?? newEditorialPhotos.actExercise).height}
                    priority
                    sizes="(max-width: 900px) 100vw, 46vw"
                  />
                  <figcaption className="scene-caption">
                    {illustrativePhotoCredit.label[locale]}
                  </figcaption>
                </figure>
              ) : null}
              {!isAct ? enquiryCard : null}
            </div>
          </div>
        </section>

        {programme.slug.current.startsWith('acceptance-commitment-therapy') ? (
          <>
            <ActHexaflex locale={locale} />
            <p className="study-path">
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
            <p className={styles.contentInner}>
              <Link href="#programme-outline">
                {discoverCopy[locale].practice}
              </Link>
            </p>
          )}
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
              </section>
              {isAct ? enquiryCard : null}
            </div>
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
              <ButtonLink
                href={contactHref}
                data-public-action="Programme enquiry opened"
              >
                {primaryActionLabel}
              </ButtonLink>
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
