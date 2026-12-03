import { localizeHref } from '@luminol/localization';
import { ButtonLink, Card } from '@luminol/ui';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../lib/public-metadata';
import { publicSearch } from '../lib/public-seo';
import Image from 'next/image';
import Link from 'next/link';

import { AcademyLightFlow } from '../components/academy-light-flow';
import { OrganizationJsonLd } from '../components/organization-json-ld';
import { PublishedProgrammeSpotlight } from '../components/published-programme-spotlight';
import { SiteFooter, SiteHeader } from '../components/site-shell';
import { getPublicCopy } from '../lib/public-localization';
import { getRequestLocale } from '../lib/request-locale';
import { getSchools } from '../lib/schools';
import {
  founderEditorialPortrait,
  founderNameByLocale,
  founderPath,
} from '../lib/founder';
import { HomeEvents } from '../components/events-section';
import { PhotoCard } from '../components/live-photo';
import {
  editorialPhotos,
  homeSchoolPhotos,
  illustrativePhotoCredit,
} from '../lib/people-photos';
import styles from './home.module.css';

const editorial = {
  en: {
    founder: 'Meet the founder',
    library: 'Psychology Library',
    libraryIntro:
      'Explore practical reading on psychology, family support and clinical training.',
    libraryAction: 'Browse the library',
  },
  fr: {
    founder: 'Rencontrer la fondatrice',
    library: 'Bibliothèque de psychologie',
    libraryIntro:
      'Explorez des lectures pratiques sur la psychologie, l’accompagnement des familles et la formation clinique.',
    libraryAction: 'Parcourir la bibliothèque',
  },
  ar: {
    founder: 'تعرّف على المؤسّسة',
    library: 'مكتبة علم النفس',
    libraryIntro:
      'استكشف قراءات عملية في علم النفس ودعم الأسرة والتكوين العيادي.',
    libraryAction: 'تصفّح المكتبة',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(locale, '/', publicSearch['/'][locale]);
}

export default async function Page() {
  const locale = await getRequestLocale();
  const publicCopy = getPublicCopy(locale);
  const copy = publicCopy.home;
  const schoolList = Object.values(getSchools(locale));
  const schoolTone = {
    psychology: styles.psychology ?? '',
    languages: styles.languages ?? '',
    training: styles.training ?? '',
  };
  const story = editorial[locale];
  const arrow = locale === 'ar' ? '←' : '→';
  return (
    <>
      <SiteHeader />
      <OrganizationJsonLd description={publicSearch['/'][locale].description} />
      <main
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-cosmos
        data-academy-home
      >
        <section
          id="top"
          className={styles.hero}
          aria-labelledby="hero-title"
          data-light-flow
        >
          <div className={styles.heroCopy}>
            <h1 id="hero-title" className={styles.heroTitle} data-no-split>
              {publicSearch['/'][locale].heading}
            </h1>
            <p className={styles.heroLede}>{copy.heroLede}</p>
            <div className={styles.heroActions}>
              <ButtonLink
                href={localizeHref(locale, '/consultations')}
                size="lg"
              >
                {copy.bookConsultation}
              </ButtonLink>
              <ButtonLink
                href={localizeHref(locale, '/programmes')}
                size="lg"
                variant="secondary"
              >
                {copy.exploreSchools}
              </ButtonLink>
            </div>
          </div>
          <AcademyLightFlow
            className={styles.sculpture ?? ''}
            rtl={locale === 'ar'}
          />
        </section>
        <dl className={styles.proof} aria-label={copy.strengthsAria}>
          <div>
            <dt>3</dt>
            <dd>{copy.connectedSchools}</dd>
          </div>
          <div>
            <dt>31+</dt>
            <dd>{copy.humanJourney}</dd>
          </div>
          <div>
            <dt>AR · FR · EN</dt>
            <dd>{copy.multilingualFoundation}</dd>
          </div>
        </dl>

        <PublishedProgrammeSpotlight locale={locale} />

        <section
          id="schools"
          className={`${styles.section} ${styles.schoolsSection}`}
          aria-labelledby="home-schools-title"
          data-light-flow
        >
          <div className={styles.sectionHeading}>
            <div>
              <h2 id="home-schools-title">{copy.schoolsEyebrow}</h2>
            </div>
          </div>
          <svg
            className={styles.schoolBranches}
            viewBox="0 0 600 38"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              pathLength="1"
              d="M300 2V13M300 13C245 13 113 12 100 37M300 13V37M300 13C355 13 487 12 500 37"
            />
          </svg>
          <div className={styles.schoolGrid}>
            {schoolList.map((school) => (
              <Card
                className={`${styles.schoolCard} ${schoolTone[school.slug]}`}
                id={school.slug}
                key={school.slug}
                aria-labelledby={`home-school-${school.slug}-title`}
                data-school-card
              >
                <figure
                  className={styles.schoolArt}
                  data-academy-media={school.slug}
                  data-media-source={illustrativePhotoCredit.source}
                  data-media-license={illustrativePhotoCredit.license}
                  data-media-crop="center-center"
                >
                  <Image
                    className={styles.schoolPhoto}
                    src={homeSchoolPhotos[school.slug].src}
                    alt={homeSchoolPhotos[school.slug].alt[locale]}
                    fill
                    sizes="(max-width: 620px) 90vw, (max-width: 1000px) 38vw, 27vw"
                  />
                  <figcaption className="scene-caption">
                    {illustrativePhotoCredit.label[locale]}
                  </figcaption>
                </figure>
                <div className={styles.schoolDetails}>
                  <h3 id={`home-school-${school.slug}-title`}>{school.name}</h3>
                  <p className={styles.schoolPromise}>{school.promise}</p>
                  <Link
                    className={styles.textLink}
                    href={localizeHref(locale, `/schools/${school.slug}`)}
                    aria-label={`${copy.discoverSchool}: ${school.name}`}
                  >
                    {copy.discoverSchool}{' '}
                    <span aria-hidden="true">
                      {locale === 'ar' ? '←' : '→'}
                    </span>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section
          id="about"
          className={styles.founder}
          aria-labelledby="home-about-title"
          data-light-flow
        >
          <div className={styles.founderCopy}>
            <p className={styles.eyebrow}>{copy.aboutEyebrow}</p>
            <h2 id="home-about-title">{founderNameByLocale[locale]}</h2>
            <p>{copy.aboutBody}</p>
            <Link
              className={styles.textLink}
              href={localizeHref(locale, founderPath)}
            >
              {story.founder} <span aria-hidden="true">{arrow}</span>
            </Link>
          </div>
          <figure
            className={styles.founderPortrait}
            data-media-source={founderEditorialPortrait.source}
            data-media-crop="right-portrait"
          >
            <Image
              src={founderEditorialPortrait.src}
              alt={founderNameByLocale[locale]}
              fill
              sizes="(max-width: 700px) 90vw, 40vw"
            />
          </figure>
          <PhotoCard
            photo={editorialPhotos.seminar}
            className={styles.academyPhoto}
            locale={locale}
            sizes="(max-width: 1440px) 92vw, 1260px"
            caption
          />
        </section>

        <HomeEvents locale={locale} />

        <section
          data-paper
          className={styles.library}
          aria-labelledby="home-library-title"
          data-light-flow
        >
          <h2 id="home-library-title">{story.library}</h2>
          <p>{story.libraryIntro}</p>
          <ButtonLink
            variant="secondary"
            href={localizeHref(locale, '/psy-library')}
          >
            {story.libraryAction} <span aria-hidden="true">{arrow}</span>
          </ButtonLink>
        </section>

        <section
          id="contact"
          className={styles.cta}
          aria-labelledby="home-contact-title"
          data-light-flow
        >
          <div>
            <h2 id="home-contact-title">{copy.ctaTitle}</h2>
            <p>{copy.ctaBody}</p>
          </div>
          <ButtonLink href={localizeHref(locale, '/contact')} size="lg">
            {copy.startConversation} <span aria-hidden="true">{arrow}</span>
          </ButtonLink>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
