import { localizeHref } from '@luminol/localization';
import { ButtonLink, Card } from '@luminol/ui';
import type { Metadata } from 'next';
import Link from 'next/link';

import { AcademyReviewCarousel } from '../components/academy-review-carousel';
import { ArchiveGallery } from '../components/archive-gallery';
import { BreathingSpace } from '../components/breathing-space';
import { DocumentaryScroll } from '../components/documentary-scroll';
import { HomeEvents } from '../components/events-section';
import { PhotoBand, PhotoCard } from '../components/live-photo';
import { MindSection } from '../components/mind-section';
import { OrganizationJsonLd } from '../components/organization-json-ld';
import { PublishedProgrammeSpotlight } from '../components/published-programme-spotlight';
import { SiteFooter, SiteHeader } from '../components/site-shell';
import { ThoughtNetwork } from '../components/thought-network';
import { academyArchive, academyArchiveLabel } from '../lib/academy-archive';
import { founderExperience, founderNav, founderPath } from '../lib/founder';
import { homeSchoolPhotos, peoplePhotos } from '../lib/people-photos';
import { getPublicCopy } from '../lib/public-localization';
import { buildPublicMetadata } from '../lib/public-metadata';
import { publicSearch } from '../lib/public-seo';
import { getRequestLocale } from '../lib/request-locale';
import { getSchools } from '../lib/schools';
import styles from './home.module.css';

const editorial = {
  en: {
    founder: 'Kheddaoui Fettouma',
    archive: 'Learning at Luminol',
    studio: 'During a session on child psychology',
    practice:
      'Work through examples, exchange feedback and practise skills you can take into your work and daily life.',
  },
  fr: {
    founder: 'Kheddaoui Fettouma',
    archive: 'La formation à Luminol, en images',
    studio: 'Pendant une séance de psychologie de l’enfant',
    practice:
      'Travaillez sur des exemples, échangez des retours et entraînez-vous à mobiliser vos acquis au travail comme au quotidien.',
  },
  ar: {
    founder: 'خداوي فطومة',
    archive: 'لحظات من التكوين في لومينول',
    studio: 'خلال حصة في علم نفس الطفل',
    practice:
      'ناقش أمثلة وتبادل الملاحظات وتدرّب على مهارات يمكنك استخدامها في العمل والحياة اليومية.',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(locale, '/', publicSearch['/'][locale]);
}

export default async function Page() {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).home;
  const text = editorial[locale];
  const arrow = locale === 'ar' ? '←' : '→';
  const schools = Object.values(getSchools(locale));

  return (
    <>
      <SiteHeader />
      <DocumentaryScroll />
      <OrganizationJsonLd description={publicSearch['/'][locale].description} />
      <main
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-cosmos
        data-documentary-home
      >
        <div className={styles.chapter} data-home-chapter>
          <section
            id="top"
            className={styles.hero}
            aria-labelledby="hero-title"
            data-home-hero
          >
            <div className={styles.heroCopy}>
              <h1 id="hero-title" data-no-split>
                {publicSearch['/'][locale].heading}
              </h1>
              <p>{copy.heroLede}</p>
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
            <div className={styles.heroPhoto}>
              <PhotoBand
                photo={academyArchive.seminar}
                locale={locale}
                reveal="editorial"
                className={styles.heroBand}
                priority
              />
              <span className={styles.heroCaption}>
                {academyArchiveLabel[locale]}
              </span>
            </div>
          </section>

          <dl className={styles.proof} aria-label={copy.strengthsAria}>
            <div>
              <dt>3</dt>
              <dd>{copy.connectedSchools}</dd>
            </div>
            <div>
              <dt dir="ltr">{founderExperience}</dt>
              <dd>{copy.humanJourney}</dd>
            </div>
            <div>
              <dt dir="ltr">AR · FR · EN</dt>
              <dd>{copy.multilingualFoundation}</dd>
            </div>
          </dl>

          <PublishedProgrammeSpotlight locale={locale} />

          <section
            id="schools"
            className={styles.schools}
            aria-labelledby="home-schools-title"
          >
            <div className={styles.schoolHeading}>
              <h2 id="home-schools-title" data-no-split>
                {copy.schoolsEyebrow}
              </h2>
              <svg
                viewBox="0 0 600 42"
                preserveAspectRatio="none"
                className={styles.branches}
                aria-hidden="true"
              >
                <path
                  pathLength="1"
                  d="M300 1V12M300 12C236 12 102 11 100 41M300 12V41M300 12C364 12 498 11 500 41"
                />
              </svg>
            </div>
            <div className={styles.schoolGrid}>
              {schools.map((school) => (
                <Card
                  key={school.slug}
                  id={school.slug}
                  className={styles.schoolCard}
                  data-school-card
                  data-school-tone={school.slug}
                  aria-labelledby={`home-school-${school.slug}-title`}
                >
                  <PhotoCard
                    photo={
                      school.slug === 'psychology'
                        ? academyArchive.classroom
                        : homeSchoolPhotos[school.slug]
                    }
                    locale={locale}
                    className={styles.schoolMedia}
                    sizes="(max-width: 700px) 90vw, 29vw"
                  />
                  <div className={styles.schoolBody}>
                    <h3 id={`home-school-${school.slug}-title`}>
                      {school.name}
                    </h3>
                    <p>{school.promise}</p>
                    <Link
                      href={localizeHref(locale, `/schools/${school.slug}`)}
                      className={styles.textLink}
                      aria-label={`${copy.discoverSchool}: ${school.name}`}
                    >
                      {copy.discoverSchool}{' '}
                      <span aria-hidden="true">{arrow}</span>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>

        <section
          id="about"
          className={styles.founder}
          aria-labelledby="home-about-title"
          data-founder-theme
        >
          <PhotoCard
            photo={academyArchive.founder}
            locale={locale}
            className={styles.founderPortrait}
          />
          <div className={styles.founderCopy}>
            <p className={styles.kicker}>{copy.aboutEyebrow}</p>
            <h2 id="home-about-title" data-no-split>
              {text.founder}
            </h2>
            <p>{copy.aboutLede}</p>
            <p>{copy.aboutBody}</p>
            <ul className={styles.values}>
              {copy.values.map((value) => (
                <li key={value}>{value}</li>
              ))}
            </ul>
            <Link
              href={localizeHref(locale, founderPath)}
              className={styles.textLink}
            >
              {founderNav[locale].description}{' '}
              <span aria-hidden="true">{arrow}</span>
            </Link>
          </div>
          <div className={styles.teaching}>
            <PhotoCard
              photo={academyArchive.founderTeaching}
              locale={locale}
              className={styles.teachingPhoto}
              sizes="(max-width: 700px) 95vw, 29vw"
            />
            <p>{text.studio}</p>
          </div>
        </section>

        <div className={styles.archive}>
          <ArchiveGallery
            id="home-archive-title"
            title={text.archive}
            locale={locale}
            photos={[
              academyArchive.certificateGroup,
              academyArchive.certificateHandover,
              academyArchive.ceremony,
            ]}
          />
        </div>
        <AcademyReviewCarousel locale={locale} />

        <HomeEvents locale={locale} />

        <section
          id="approach"
          className={styles.approach}
          aria-labelledby="home-approach-title"
        >
          <div className={styles.approachCopy}>
            <ThoughtNetwork className={styles.network} />
            <p className={styles.kicker}>{copy.approachEyebrow}</p>
            <h2 id="home-approach-title" data-no-split>
              {copy.approachTitle}
            </h2>
            <p>{copy.approachIntro}</p>
            <p>{text.practice}</p>
            <Link
              className={styles.textLink}
              href={localizeHref(locale, '/approach')}
            >
              {copy.approachEyebrow} <span aria-hidden="true">{arrow}</span>
            </Link>
          </div>
          <div className={styles.approachPractice}>
            <PhotoCard
              photo={peoplePhotos.academySupervision}
              locale={locale}
              className={styles.approachPhoto}
              sizes="(max-width: 700px) 90vw, 37vw"
            />
            <ul>
              {copy.principles.map((principle) => (
                <li key={principle.title}>
                  <h3>{principle.title}</h3>
                  <p>{principle.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <MindSection locale={locale} />
        <BreathingSpace locale={locale} />

        <section
          id="contact"
          className={styles.cta}
          aria-labelledby="home-contact-title"
        >
          <div>
            <p className={styles.kicker}>{copy.ctaEyebrow}</p>
            <h2 id="home-contact-title" data-no-split>
              {copy.ctaTitle}
            </h2>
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
