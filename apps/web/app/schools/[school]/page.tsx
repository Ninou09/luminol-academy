import { StudyLink } from '../../../components/study-link';

import { localizeHref, type Locale } from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../../lib/public-metadata';
import { publicSearch } from '../../../lib/public-seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AcademyImage } from '../../../components/academy-image';
import { LessonReel } from '../../../components/lesson-reel';
import { ArchiveGallery } from '../../../components/archive-gallery';
import { academyArchive } from '../../../lib/academy-archive';
import {
  EditorialMedia,
  type EditorialMediaAsset,
} from '../../../components/editorial-media';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import {
  buildProgrammeContactHref,
  buildSchoolContactHref,
} from '../../../lib/programme-contact';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammePublicCopy,
  localizeProgrammeWaitlistAction,
  localizeProgrammeWaitlistLabel,
} from '../../../lib/programme-presentation';
import { getPublicCopy } from '../../../lib/public-localization';
import { getRequestLocale } from '../../../lib/request-locale';
import {
  buildSanityProgrammeImageUrl,
  getProgrammesForSchool,
} from '../../../lib/sanity';
import { getSchools, isSchoolSlug, schools } from '../../../lib/schools';
import styles from './page.module.css';
import { SchoolAnswerSection } from './school-answer-section';
import Image from 'next/image';
import { PhotoCard } from '../../../components/live-photo';
import {
  homeSchoolPhotos,
  illustrativePhotoCredit,
  programmePhotos,
} from '../../../lib/people-photos';
import { schoolReviewPhotos as reviewed } from '../../../lib/school-review-photos';
import { refreshPhotos } from '../../../lib/refresh-photos';

type SchoolPageProps = {
  params: Promise<{ school: string }>;
};

export function generateStaticParams() {
  return Object.keys(schools).map((school) => ({ school }));
}

export async function generateMetadata({
  params,
}: SchoolPageProps): Promise<Metadata> {
  const { school: slug } = await params;
  if (!isSchoolSlug(slug)) return {};

  const locale = await getRequestLocale();
  const pathname = `/schools/${slug}` as const;
  return buildPublicMetadata(locale, pathname, publicSearch[pathname][locale]);
}

const schoolScenes = {
  psychology: {
    hero: reviewed.psychologyHero,
    promise: reviewed.psychologyPromise,
    audience: refreshPhotos.psychPeople,
    journey: [
      refreshPhotos.psychListen,
      refreshPhotos.psychClarity,
      refreshPhotos.psychForward,
    ],
    programmes: [
      ...programmePhotos.psychology.slice(0, 3),
      reviewed.psychologyAct,
    ],
  },
  languages: {
    hero: homeSchoolPhotos.languages,
    promise: reviewed.languagePromise,
    audience: refreshPhotos.languageAudience,
    journey: [reviewed.assessment, reviewed.practice, reviewed.voice],
    programmes: [
      reviewed.english,
      reviewed.french,
      reviewed.levels,
      reviewed.speaking,
    ],
  },
  training: {
    hero: reviewed.trainingHero,
    promise: reviewed.trainingPromise,
    audience: reviewed.trainingAudience,
    journey: [reviewed.outcome, reviewed.trainingPractice, reviewed.apply],
    programmes: [
      reviewed.leadership,
      reviewed.communication,
      reviewed.digital,
      reviewed.workshop,
    ],
  },
};

/** Each default programme card gets its own living photograph. */
function programmeFallbackAsset(
  school: 'psychology' | 'languages' | 'training',
  index: number,
  locale: Locale,
  slug?: string,
): EditorialMediaAsset | null {
  const photo =
    slug === 'acceptance-commitment-therapy-act'
      ? reviewed.psychologyAct
      : schoolScenes[school].programmes[index];
  return photo
    ? {
        src: photo.src,
        alt: photo.alt[locale],
        source: 'illustrative',
      }
    : null;
}

export default async function SchoolPage({ params }: SchoolPageProps) {
  const { school: slug } = await params;
  if (!isSchoolSlug(slug)) notFound();

  const locale = await getRequestLocale();
  const publicCopy = getPublicCopy(locale);
  const copy = publicCopy.schoolPage;
  const localizedSchools = getSchools(locale);
  const school = localizedSchools[slug];
  const browseProgrammes = {
    en: 'Explore programmes',
    fr: 'Voir les programmes',
    ar: 'استعرض البرامج',
  }[locale];

  const cmsProgrammes = await getProgrammesForSchool(slug);
  const programmes: Array<{
    id: string;
    title: string;
    description: string;
    slug?: string;
    delivery?: string | null;
    languages?: string[];
    actionLabel?: string;
    image?: EditorialMediaAsset | null;
  }> = cmsProgrammes?.length
    ? cmsProgrammes.map((programme) => {
        const programmeSlug = programme.slug?.current;
        const isWaitlist = programmeSlug
          ? isProgrammeWaitlist(programmeSlug)
          : false;
        const programmeCopy = programmeSlug
          ? localizeProgrammePublicCopy(locale, {
              ...programme,
              slug: { current: programmeSlug },
            })
          : { title: programme.title, summary: programme.summary };

        return {
          id: programme._id,
          title: programmeCopy.title,
          description: programmeCopy.summary,
          slug: programmeSlug,
          delivery: isWaitlist
            ? localizeProgrammeWaitlistLabel(locale)
            : localizeProgrammeDelivery(locale, programme.delivery),
          languages: isWaitlist
            ? []
            : (programme.languages ?? []).map(
                (language) => publicCopy.programmes.languageNames[language],
              ),
          actionLabel: isWaitlist
            ? localizeProgrammeWaitlistAction(locale)
            : copy.askProgram,
          image:
            !isWaitlist && programme.image
              ? {
                  src: buildSanityProgrammeImageUrl(programme.image),
                  alt: programme.image.alt,
                  source: 'sanity' as const,
                }
              : null,
        };
      })
    : school.programs.map((programme) => ({
        id: programme.title,
        title: programme.title,
        description: programme.description,
      }));
  const schoolNavigation = {
    en: {
      label: 'On this page',
      programmes: 'Programmes',
      journey: 'Learning approach',
      audience: 'Who it is for',
      questions: 'Questions & answers',
    },
    fr: {
      label: 'Sur cette page',
      programmes: 'Programmes',
      journey: 'Notre approche',
      audience: 'À qui s’adresse cette école ?',
      questions: 'Questions et réponses',
    },
    ar: {
      label: 'في هذه الصفحة',
      programmes: 'البرامج',
      journey: 'منهج التعلّم',
      audience: 'الفئات المستهدفة',
      questions: 'الأسئلة والأجوبة',
    },
  }[locale];
  const relatedSchools = Object.values(localizedSchools).filter(
    (item) => item.slug !== school.slug,
  );
  const schoolTone = {
    psychology: styles.psychology ?? '',
    languages: styles.languages ?? '',
    training: styles.training ?? '',
  };

  return (
    <>
      <SiteHeader
        locationDetail={[
          { href: '/schools', label: copy.schoolsLabel },
          { href: `/schools/${slug}`, label: school.name },
        ]}
      />
      <main
        data-edition="schools-school"
        id="main-content"
        tabIndex={-1}
        className={`${styles.page} ${schoolTone[school.slug]}`}
        data-editorial-surface
      >
        <section
          className={styles.hero}
          aria-labelledby="school-hero-title"
          data-school-hero={school.slug}
        >
          <div className={styles.heroCopy} data-reveal>
            <p data-kicker className={styles.eyebrow}>
              <span className={styles.schoolNumber} aria-hidden="true">
                {school.number}
              </span>
              {school.eyebrow}
            </p>
            <h1 id="school-hero-title" data-editorial-heading="hero">
              {publicSearch[`/schools/${slug}`][locale].heading}
            </h1>

            <p className={styles.heroLede}>{school.introduction}</p>
            <ul className={styles.schoolPillars}>
              {school.visualWords.map((word) => (
                <li key={word}>{word}</li>
              ))}
            </ul>
            <div className={styles.heroActions}>
              <ButtonLink href="#programs" size="lg">
                {copy.explorePrograms} <span aria-hidden="true">↓</span>
              </ButtonLink>
              <ButtonLink
                href={
                  slug === 'psychology'
                    ? localizeHref(locale, '/consultations')
                    : buildSchoolContactHref(locale, slug)
                }
                size="lg"
                variant="secondary"
              >
                {slug === 'psychology'
                  ? {
                      en: 'Consultations',
                      fr: 'Consultations',
                      ar: 'الاستشارات',
                    }[locale]
                  : copy.startJourney}
              </ButtonLink>
            </div>
            <div className={styles.pathways}>
              {slug === 'psychology' ? (
                <a href={localizeHref(locale, '/psy-library')}>
                  {
                    {
                      en: 'Psychology Library',
                      fr: 'Bibliothèque de psychologie',
                      ar: 'المكتبة النفسية',
                    }[locale]
                  }{' '}
                  {locale === 'ar' ? '←' : '→'}
                </a>
              ) : (
                programmes.map((p, i) => (
                  <a
                    key={p.id}
                    href={'#school-programme-' + (i + 1) + '-title'}
                  >
                    {p.title}
                  </a>
                ))
              )}
            </div>
          </div>

          <AcademyImage
            className={styles.heroVisual}
            school={school.slug}
            locale={locale}
            priority
            sizes="(max-width: 1000px) 115vw, (max-width: 1500px) 64vw, 1000px"
            scene={schoolScenes[slug].hero}
            sceneKind="photo"
          />
        </section>

        <nav
          className={styles.schoolNavigation}
          aria-label={schoolNavigation.label}
          data-school-navigation
        >
          <span>{schoolNavigation.label}</span>
          <ul>
            <li>
              <a href="#programs">{schoolNavigation.programmes}</a>
            </li>
            <li>
              <a href="#school-journey-title">{schoolNavigation.journey}</a>
            </li>
            <li>
              <a href="#school-audience-title">{schoolNavigation.audience}</a>
            </li>
            <li>
              <a href="#school-answers">{schoolNavigation.questions}</a>
            </li>
          </ul>
        </nav>

        <section
          className={styles.promiseBand}
          role="region"
          aria-labelledby="school-promise-title"
          data-media-source={illustrativePhotoCredit.source}
          data-media-license={illustrativePhotoCredit.license}
          data-media-crop="center-center"
          data-reveal
        >
          <Image
            className={`${styles.promiseArt} ${styles.promisePhoto}`}
            src={schoolScenes[slug].promise.src}
            alt=""
            width={schoolScenes[slug].promise.width}
            height={schoolScenes[slug].promise.height}
            sizes="(max-width: 600px) 145vw, 100vw"
            quality={90}
            aria-hidden="true"
            data-photo-presentation="zoom"
          />
          <p id="school-promise-title">{copy.promiseLabel}</p>
          <blockquote>{school.promise}</blockquote>
        </section>

        <section
          id="programs"
          className={styles.section}
          aria-labelledby="school-programmes-title"
        >
          <div className={styles.sectionHeading} data-reveal>
            <div>
              <p data-kicker className={styles.eyebrow}>
                {copy.programsEyebrow}
              </p>
              <h2 id="school-programmes-title" data-editorial-heading="section">
                {copy.programsTitle}
              </h2>
            </div>
            <Link
              className={styles.catalogueLink}
              href={localizeHref(locale, `/programmes?school=${school.slug}`)}
            >
              {
                {
                  en: 'Browse published courses for this school',
                  fr: 'Voir les cours publiés de cette école',
                  ar: 'تصفّح الدورات المنشورة لهذه المدرسة',
                }[locale]
              }
            </Link>
          </div>
          {slug === 'languages' && <StudyLink locale={locale} language />}
          <div className={styles.programGrid}>
            {programmes.map((program, index) => (
              <article
                className={styles.programCard}
                key={program.id}
                aria-labelledby={`school-programme-${index + 1}-title`}
                data-programme-card
                data-reveal
              >
                <EditorialMedia
                  className={styles.programMedia}
                  school={school.slug}
                  asset={
                    (program.slug === 'acceptance-commitment-therapy-act'
                      ? programmeFallbackAsset(
                          slug,
                          index,
                          locale,
                          program.slug,
                        )
                      : program.image) ??
                    programmeFallbackAsset(
                      school.slug,
                      index,
                      locale,
                      program.slug,
                    )
                  }
                />
                <span className={styles.index} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 id={`school-programme-${index + 1}-title`} dir="auto">
                  {program.slug ? (
                    <Link
                      href={localizeHref(locale, `/programmes/${program.slug}`)}
                    >
                      {program.title}
                    </Link>
                  ) : (
                    program.title
                  )}
                </h3>
                {program.delivery || program.languages?.length ? (
                  <ul className={styles.programFacts}>
                    {program.delivery && <li>{program.delivery}</li>}
                    {program.languages?.map((language) => (
                      <li key={language}>{language}</li>
                    ))}
                  </ul>
                ) : null}
                <p dir="auto">{program.description}</p>
                <Link
                  href={
                    program.slug
                      ? buildProgrammeContactHref(locale, program.slug)
                      : localizeHref(
                          locale,
                          `/programmes?school=${school.slug}`,
                        )
                  }
                  aria-label={`${program.slug ? (program.actionLabel ?? copy.askProgram) : browseProgrammes}: ${program.title}`}
                >
                  {program.slug
                    ? (program.actionLabel ?? copy.askProgram)
                    : browseProgrammes}{' '}
                  <b aria-hidden="true">{locale === 'ar' ? '←' : '→'}</b>
                </Link>
              </article>
            ))}
          </div>
        </section>

        {slug === 'psychology' && (
          <ArchiveGallery
            locale={locale}
            id="psychology-workshop-gallery"
            title={
              {
                en: 'Practice in pictures',
                fr: 'Les ateliers en images',
                ar: 'أنشطة الورش بالصور',
              }[locale]
            }
            photos={[
              academyArchive.patterns,
              academyArchive.shapes,
              academyArchive.paints,
              academyArchive.painting,
              academyArchive.drawing,
            ]}
          />
        )}

        {slug === 'psychology' && <LessonReel locale={locale} />}
        <section
          className={styles.method}
          aria-labelledby="school-journey-title"
        >
          <div className={styles.methodHeading} data-reveal>
            <p className={`${styles.eyebrow} ${styles.eyebrowLight}`}>
              {copy.journeyEyebrow}
            </p>
            <h2 id="school-journey-title">{copy.journeyTitle}</h2>
          </div>
          <ol>
            {school.approach.map((step, index) => (
              <li key={step.title} data-reveal>
                <PhotoCard
                  photo={schoolScenes[slug].journey[index]!}
                  locale={locale}
                  className={styles.journeyPhoto}
                  sizes="(max-width: 650px) 100vw, (max-width: 900px) 40vw, 30vw"
                />
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className={`${styles.section} ${styles.audience}`}
          aria-labelledby="school-audience-title"
        >
          <div className={styles.audienceText} data-reveal>
            <p className={styles.eyebrow}>{copy.audienceEyebrow}</p>
            <h2 id="school-audience-title">{copy.audienceTitle}</h2>
            <ul>
              {school.audiences.map((audience) => (
                <li key={audience}>{audience}</li>
              ))}
            </ul>
          </div>
          <PhotoCard
            photo={schoolScenes[slug].audience}
            locale={locale}
            className={styles.audiencePhoto}
            sizes="(max-width: 900px) 100vw, 46vw"
          />
        </section>

        <aside
          className={`${styles.section} ${styles.note}`}
          aria-label={copy.noteAria}
          data-reveal
        >
          <span>{copy.important}</span>
          <p>{school.note}</p>
        </aside>

        <SchoolAnswerSection locale={locale} school={slug} />

        <section
          className={`${styles.section} ${styles.related}`}
          aria-labelledby="related-schools-title"
        >
          <p className={styles.eyebrow} data-reveal>
            {copy.relatedEyebrow}
          </p>
          <div className={styles.relatedHeading} data-reveal>
            <h2 id="related-schools-title">{copy.relatedTitle}</h2>
            <p>{copy.relatedBody}</p>
          </div>
          <div className={styles.relatedGrid}>
            {relatedSchools.map((related) => {
              const relatedTitleId = `related-school-${related.slug}-title`;

              return (
                <Link
                  href={localizeHref(locale, `/schools/${related.slug}`)}
                  key={related.slug}
                  aria-labelledby={relatedTitleId}
                  data-related-school={related.slug}
                  data-reveal
                >
                  <h3 id={relatedTitleId}>{related.name}</h3>
                  <b aria-hidden="true">{locale === 'ar' ? '←' : '→'}</b>
                </Link>
              );
            })}
          </div>
        </section>

        <section
          className={styles.finalCta}
          role="region"
          aria-labelledby="school-cta-title"
          data-reveal
        >
          <div className={styles.finalCtaText}>
            <p className={`${styles.eyebrow} ${styles.eyebrowLight}`}>
              {copy.ctaEyebrow}
            </p>
            <h2 id="school-cta-title">{copy.ctaTitle}</h2>
          </div>
          <ButtonLink href={buildSchoolContactHref(locale, slug)} size="lg">
            {copy.startJourney}{' '}
            <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
          </ButtonLink>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
