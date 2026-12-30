import { StudyLink } from '../components/study-link';
import { MotionControl } from '../components/motion-control';
import { GoldWeave } from '../components/gold-weave';
import { localizeHref } from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment, Suspense, type CSSProperties } from 'react';

import { AcademyReviewCarousel } from '../components/academy-review-carousel';
import { ArchiveGallery } from '../components/archive-gallery';
import { BreathingSpace } from '../components/breathing-space';
import { CinematicBackdrop } from '../components/cinematic-backdrop';
import { DeferredDocumentaryScroll } from '../components/deferred-scroll-motion';
import { HomeEvents } from '../components/events-section';
import { BlidaSlides } from '../components/blida-slides';
import { PhotoCard } from '../components/live-photo';
import { MindSection } from '../components/mind-section';
import { OrganizationJsonLd } from '../components/organization-json-ld';
import { PublishedProgrammeSpotlight } from '../components/published-programme-spotlight';
import { SiteFooter, SiteHeader } from '../components/site-shell';
import { ThoughtNetwork } from '../components/thought-network';
import { VelocityMarquee } from '../components/velocity-marquee';
import { cinematicCopy } from '../lib/academy-media';
import { academyArchive, academyArchiveLabel } from '../lib/academy-archive';
import {
  founderCopy,
  founderExperience,
  founderNav,
  founderPath,
} from '../lib/founder';
import { founderPhotoCredit, founderPhotos } from '../lib/founder-photos';
import { homePhotos } from '../lib/home-photos';
import { getPublicCopy } from '../lib/public-localization';
import { buildPublicMetadata } from '../lib/public-metadata';
import { publicSearch } from '../lib/public-seo';
import { getRequestLocale } from '../lib/request-locale';
import { getSchools } from '../lib/schools';
import finale from './home-finale.module.css';
import styles from './home.module.css';

const editorial = {
  en: {
    heroAccent: 'professional training in Blida',
    approachAccent: 'changes how you live.',
    aboutAccent: 'human potential.',
    schoolIntro:
      'Explore support for your wellbeing, practise a language or develop a skill for work.',
    aboutLink: 'Get to know the academy',
    founderBio:
      'A clinical psychologist and former university lecturer in Blida, she is the founder of Luminol Academy.',
    founderMilestone: 'Founded Luminol Academy',
    archive: 'Learning at Luminol',
    archiveIntro:
      'From a child psychology session to certificate presentations, a look inside life at the academy.',
  },
  fr: {
    heroAccent: 'formation professionnelle à Blida',
    approachAccent: 'transforme le quotidien.',
    aboutAccent: 'le potentiel humain.',
    schoolIntro:
      'Trouvez un accompagnement, pratiquez une langue ou développez une compétence professionnelle.',
    aboutLink: 'Faire connaissance avec l’académie',
    founderBio:
      'Psychologue clinicienne et ancienne enseignante à l’université de Blida, elle est la fondatrice de Luminol Academy.',
    founderMilestone: 'Fondation de Luminol Academy',
    archive: 'La formation à Luminol, en images',
    archiveIntro:
      'D’une séance de psychologie de l’enfant à la remise des certificats, découvrez la vie de l’académie.',
  },
  ar: {
    heroAccent: 'والتكوين المهني في البليدة',
    approachAccent: 'تغيّر طريقة عيشنا.',
    aboutAccent: 'الإمكانات البشرية.',
    schoolIntro:
      'تعرّف على سبل دعم توازنك النفسي، أو مارس لغة جديدة، أو طوّر مهارة مهنية.',
    aboutLink: 'تعرّف على الأكاديمية',
    founderBio:
      'أخصائية نفسية عيادية ومدرّسة سابقة بجامعة البليدة، وهي مؤسّسة أكاديمية لومينول.',
    founderMilestone: 'تأسيس أكاديمية لومينول',
    archive: 'لحظات من التكوين في لومينول',
    archiveIntro:
      'من حصة في علم نفس الطفل إلى تسليم الشهادات، لقطات من الحياة في الأكاديمية.',
  },
} as const;

const homeFounderPortrait = {
  ...founderPhotos.vertical,
  credit: {
    ...founderPhotoCredit,
    crop: 'centered-portrait',
    label: academyArchiveLabel,
  },
};

function HeadingText({ text, accent }: { text: string; accent: string }) {
  if (!text.endsWith(accent)) return text;

  return (
    <>
      {text.slice(0, -accent.length)}
      <em>{accent}</em>
    </>
  );
}

const archiveCaptions = {
  en: [
    'Certificate ceremony',
    'A child psychology session',
    'Learners receive their certificates',
    'Presenting a certificate',
  ],
  fr: [
    'Remise de certificats',
    'Séance de psychologie de l’enfant',
    'Les participants reçoivent leurs certificats',
    'Présentation d’un certificat',
  ],
  ar: [
    'حفل تسليم الشهادات',
    'حصة في علم نفس الطفل',
    'المشاركون يتسلّمون شهاداتهم',
    'تقديم شهادة',
  ],
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(locale, '/', publicSearch['/'][locale]);
}

const schoolTrace = 'M0 19C180 65 329 13 450 40S700 65 830 30S1060 12 1200 41';

export default async function Page() {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).home;
  const text = editorial[locale];
  const founder = founderCopy[locale];
  const cinematic = cinematicCopy[locale];
  const arrow = locale === 'ar' ? '←' : '→';
  const schools = Object.values(getSchools(locale));

  return (
    <>
      <SiteHeader homeAccents />
      <DeferredDocumentaryScroll />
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
            data-spotlight
          >
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>Luminol Academy</p>
              <div className={styles.heroTitleFrame} data-home-hero-title>
                <h1 id="hero-title" data-editorial-heading="hero" data-no-split>
                  <HeadingText
                    text={publicSearch['/'][locale].heading}
                    accent={text.heroAccent}
                  />
                </h1>
              </div>
              <p className={styles.lede}>{copy.heroLede}</p>
              <div className={styles.heroActions}>
                <ButtonLink
                  href={localizeHref(locale, '/consultations')}
                  data-public-action="Consultation CTA clicked"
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
            <MotionControl locale={locale} />
            <div className={styles.heroPhoto} data-home-orbit>
              <span className={styles.heroOrbit} aria-hidden="true">
                <span className={styles.orbitPoints} />
                <span className={styles.orbitJewels} data-hero-jewels />
              </span>
              <BlidaSlides locale={locale} />
              <GoldWeave form="river" wide />
            </div>
          </section>

          <dl className={styles.proof} aria-label={copy.strengthsAria}>
            <div>
              <dt>{schools.length}</dt>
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

          <section
            id="schools"
            className={styles.schools}
            aria-labelledby="home-schools-title"
          >
            <svg
              className={styles.schoolTrace}
              viewBox="0 0 1200 110"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="luminol-school-gold" x1="0%" x2="100%">
                  <stop offset="0%" className={styles.traceBronze} />
                  <stop offset="22%" className={styles.traceGold} />
                  <stop offset="45%" className={styles.traceBronze} />
                  <stop offset="73%" className={styles.traceGold} />
                  <stop offset="100%" className={styles.traceBronze} />
                </linearGradient>
              </defs>
              <path className={styles.schoolTraceEtch} d={schoolTrace} />
              <path
                className={styles.schoolTraceEdge}
                pathLength="1"
                d={schoolTrace}
              />
              <path
                data-school-trace
                className={styles.schoolTraceLight}
                pathLength="1"
                d={schoolTrace}
              />
              <path
                className={styles.schoolTraceSpark}
                data-school-trace-spark
                pathLength="1"
                d={schoolTrace}
              />
              <path
                className={styles.schoolTraceLustre}
                data-school-trace-lustre
                pathLength="1"
                d={schoolTrace}
              />
            </svg>
            <span
              className={styles.lightThread}
              data-home-thread
              aria-hidden="true"
            />
            <div className={styles.shell}>
              <div className={styles.schoolHeading}>
                <div>
                  <p className={styles.eyebrow}>{copy.schoolsEyebrow}</p>
                  <h2
                    id="home-schools-title"
                    data-editorial-heading="section"
                    data-no-split
                    data-word-reveal
                  >
                    {copy.schoolsTitle.split(' ').map((word, index) => (
                      <Fragment key={`${index}-${word}`}>
                        {index > 0 && ' '}
                        <span
                          className={styles.schoolWord}
                          style={
                            {
                              '--word-delay': `${index * 45}ms`,
                            } as CSSProperties
                          }
                        >
                          {word}
                        </span>
                      </Fragment>
                    ))}
                  </h2>
                </div>
                <p>{text.schoolIntro}</p>
              </div>
              <svg
                aria-hidden="true"
                data-school-branches=""
                viewBox="0 0 900 60"
                preserveAspectRatio="none"
                fill="none"
              >
                {[150, 450, 750].map((x) => (
                  <g key={x}>
                    <path
                      className={styles.branchBase}
                      d={`M450 6 C450 30 ${x} 18 ${x} 51`}
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      className={styles.branchLight}
                      data-branch-light=""
                      d={`M450 6 C450 30 ${x} 18 ${x} 51`}
                      pathLength="1"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      className={styles.branchJewel}
                      d={`M${x} 47l3 5-3 5-3-5Z`}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))}
              </svg>
              <div className={styles.schoolGrid}>
                {schools.map((school) => (
                  <article
                    key={school.slug}
                    id={school.slug}
                    className={styles.schoolCard}
                    data-school-card
                    data-school-tone={school.slug}
                    data-tilt="4"
                    aria-labelledby={`home-school-${school.slug}-title`}
                  >
                    <Link
                      href={localizeHref(locale, `/schools/${school.slug}`)}
                      className={styles.schoolCardLink}
                    >
                      <PhotoCard
                        photo={homePhotos.schools[school.slug]}
                        locale={locale}
                        className={styles.schoolMedia}
                        sizes="(max-width: 700px) 95vw, (max-width: 1900px) 32vw, 610px"
                      />
                      <div className={styles.schoolBody}>
                        <svg
                          className={styles.schoolFiligree}
                          aria-hidden="true"
                          viewBox="0 0 64 64"
                          fill="none"
                        >
                          <path d="M4 4h56v56M60 4C35 7 28 20 24 33C40 30 55 17 60 4ZM60 4C57 30 44 38 32 40C34 24 47 10 60 4ZM60 4C48 9 44 18 42 22M60 4C57 22 60 34 48 48" />
                          <path d="M16 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
                          <circle cx="49" cy="53" r="1.7" />
                        </svg>
                        <span
                          aria-hidden="true"
                          data-school-mark={school.slug}
                        />
                        <h3 id={`home-school-${school.slug}-title`}>
                          {school.name}
                        </h3>
                        <p>{school.promise}</p>
                        <span className={styles.schoolLink}>
                          {copy.discoverSchool}{' '}
                          <span aria-hidden="true">{arrow}</span>
                        </span>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>

        <div className={styles.calendar} data-streamed-calendar>
          <span
            className={styles.lightThread}
            data-home-thread
            aria-hidden="true"
          />
          <Suspense fallback={null}>
            <PublishedProgrammeSpotlight locale={locale} />
          </Suspense>
          <Suspense
            fallback={
              <div className={styles.calendarPlaceholder} aria-hidden="true" />
            }
          >
            <HomeEvents locale={locale} />
          </Suspense>
        </div>

        <div className={styles.practice}>
          <section
            id="approach"
            className={styles.approach}
            aria-labelledby="home-approach-title"
            data-spotlight
          >
            <ThoughtNetwork className={styles.network} />
            <div className={styles.approachCopy}>
              <p className={styles.eyebrow}>{copy.approachEyebrow}</p>
              <h2
                id="home-approach-title"
                data-editorial-heading="section"
                data-no-split
              >
                <HeadingText
                  text={copy.approachTitle}
                  accent={text.approachAccent}
                />
              </h2>
              <p className={styles.lede}>{copy.approachIntro}</p>
              <Link
                className={styles.textLink}
                data-editorial-link
                href={localizeHref(locale, '/approach')}
              >
                {copy.approachEyebrow} <span aria-hidden="true">{arrow}</span>
              </Link>
            </div>
            <ul className={styles.principles}>
              {copy.principles.map((principle) => (
                <li key={principle.title}>
                  <h3>{principle.title}</h3>
                  <p>{principle.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className={styles.experiences}>
            <span
              className={styles.lightThread}
              data-home-thread
              aria-hidden="true"
            />
            <MindSection locale={locale} />
            <BreathingSpace locale={locale} />
          </div>
        </div>

        <div className={styles.academy}>
          <div className={styles.shell}>
            <section
              id="about"
              className={styles.about}
              aria-labelledby="home-about-title"
            >
              <div className={styles.aboutCopy}>
                <GoldWeave form="folio" />
                <p className={styles.eyebrow}>{copy.aboutEyebrow}</p>
                <h2
                  id="home-about-title"
                  data-editorial-heading="section"
                  data-no-split
                >
                  <HeadingText
                    text={copy.aboutTitle}
                    accent={text.aboutAccent}
                  />
                </h2>
                <p className={styles.lede}>{copy.aboutLede}</p>
                <Link
                  className={styles.textLink}
                  data-editorial-link
                  href={localizeHref(locale, '/about')}
                >
                  {text.aboutLink} <span aria-hidden="true">{arrow}</span>
                </Link>
              </div>
              <div className={styles.aboutFilm} data-home-film>
                <CinematicBackdrop
                  pauseLabel={cinematic.pause}
                  playLabel={cinematic.play}
                  src="/media/cinematic/hero-loop.mp4"
                  poster="/media/cinematic/hero-poster.webp"
                  sizes="(max-width: 760px) 94vw, (max-width: 1450px) 51vw, 720px"
                />
              </div>
            </section>

            <section
              id="home-founder"
              className={styles.founder}
              aria-labelledby="home-founder-title"
              data-founder-theme
              data-spotlight
            >
              {['top', 'bottom'].map((corner) => (
                <svg
                  key={corner}
                  className={styles.founderFloral}
                  data-corner={corner}
                  viewBox="0 0 120 120"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    data-floral-leaf=""
                    pathLength="1"
                    d="M4 116C18 62 47 26 116 4M9 96C33 91 39 64 40 56C19 60 11 76 9 96ZM27 70C48 70 59 45 60 39C40 41 29 54 27 70ZM49 47C68 48 86 31 88 22C70 21 55 31 49 47ZM71 29C88 36 105 22 110 12C92 11 79 16 71 29ZM14 106C43 110 49 90 53 80C32 80 20 90 14 106ZM38 62C34 44 14 34 8 33C9 50 21 64 38 62ZM69 35C65 18 49 9 40 7C40 24 53 34 69 35Z"
                  />
                  <path
                    pathLength="1"
                    d="M5 116C26 99 50 104 74 116M116 5C99 26 104 50 116 74M74 116C83 106 88 106 97 116M116 74C106 83 106 88 116 97"
                  />
                  <g data-floral-bloom="">
                    {[0, 60, 120, 180, 240, 300].map((angle) => (
                      <ellipse
                        key={angle}
                        cx="46"
                        cy="64"
                        rx="3.2"
                        ry="7.8"
                        transform={`rotate(${angle} 46 72)`}
                      />
                    ))}
                    <circle cx="46" cy="72" r="2.5" />
                  </g>
                  <g data-floral-bloom="">
                    {[0, 72, 144, 216, 288].map((angle) => (
                      <ellipse
                        key={angle}
                        cx="78"
                        cy="40"
                        rx="2.3"
                        ry="5.6"
                        transform={`rotate(${angle} 78 46)`}
                      />
                    ))}
                    <circle cx="78" cy="46" r="2" />
                  </g>
                  <circle cx="19" cy="46" r="1.4" />
                </svg>
              ))}
              <div
                className={styles.founderStars}
                aria-hidden="true"
                data-founder-stars=""
              >
                {[
                  [5, 6],
                  [21, 4],
                  [39, 5],
                  [63, 5],
                  [82, 8],
                  [95, 21],
                  [96, 52],
                  [94, 78],
                  [82, 94],
                  [59, 96],
                  [38, 95],
                  [13, 93],
                  [4, 76],
                  [4, 42],
                ].map(([x, y], i) => (
                  <svg
                    key={i}
                    viewBox="0 0 24 24"
                    style={
                      {
                        '--star-x': `${x}%`,
                        '--star-y': `${y}%`,
                        '--star-delay': `${(i % 7) * -0.43}s`,
                        '--star-size': `${i % 3 === 0 ? 16 : 10}px`,
                      } as CSSProperties
                    }
                  >
                    {i % 3 === 0 ? (
                      <path d="M12 1C13 8 16 11 23 12C16 13 13 16 12 23C11 16 8 13 1 12C8 11 11 8 12 1Z" />
                    ) : (
                      <path d="M12 4C16 0 20 4 17 9C24 10 24 16 17 16C18 23 11 24 10 18C4 22 0 16 6 13C0 8 6 3 10 8Z" />
                    )}
                  </svg>
                ))}
              </div>
              <div className={styles.founderFrame} data-tilt="5">
                <PhotoCard
                  photo={homeFounderPortrait}
                  locale={locale}
                  className={styles.founderPortrait}
                  sizes="(max-width: 640px) 80vw, (max-width: 1200px) 37vw, 430px"
                />
              </div>
              <div className={styles.founderCopy}>
                <p className={styles.eyebrow}>{founderNav[locale].label}</p>
                <h2
                  id="home-founder-title"
                  data-editorial-heading="section"
                  data-no-split
                >
                  {founder.name}
                </h2>
                <div className={styles.founderCrest} aria-hidden="true">
                  <svg viewBox="0 0 48 24" fill="none">
                    <path d="M0 12h10l7-7 7 7 7-7 7 7h10M10 12l7 7 7-7 7 7 7-7M24 2v20" />
                    <path d="M24 7l5 5-5 5-5-5z" />
                  </svg>
                </div>
                <p>{text.founderBio}</p>
                <dl className={styles.founderMilestone}>
                  <dt>{text.founderMilestone}</dt>
                  <dd>
                    <bdi>
                      {new Intl.NumberFormat(locale, {
                        useGrouping: false,
                      }).format(2019)}
                    </bdi>
                  </dd>
                </dl>
                <Link
                  className={styles.textLink}
                  data-editorial-link
                  href={localizeHref(locale, founderPath)}
                >
                  {founderNav[locale].description}{' '}
                  <span aria-hidden="true">{arrow}</span>
                </Link>
              </div>
            </section>
          </div>
        </div>

        <div className={styles.journal}>
          <ArchiveGallery
            id="home-archive-title"
            staggered
            title={text.archive}
            introduction={text.archiveIntro}
            captions={archiveCaptions[locale]}
            locale={locale}
            photos={[
              academyArchive.ceremony,
              academyArchive.founderTeaching,
              academyArchive.certificateGroup,
              academyArchive.certificateHandover,
            ]}
          />
          <AcademyReviewCarousel locale={locale} />
        </div>

        <div className={styles.marquee}>
          <VelocityMarquee
            words={schools.flatMap((school) =>
              school.eyebrow.split('·').map((word) => word.trim()),
            )}
          />
        </div>

        <div className={finale.sequence}>
          <section
            id="next-chapter"
            className={finale.pathway}
            aria-labelledby="pathway-title"
          >
            <div className={finale.film} data-home-film>
              <CinematicBackdrop
                pauseLabel={cinematic.pause}
                playLabel={cinematic.play}
              />
            </div>
            <div className={finale.pathwayInner}>
              <div>
                <p className={styles.eyebrow}>{copy.pathwayEyebrow}</p>
                <h2 id="pathway-title" data-no-split>
                  {copy.pathwayTitle}
                </h2>
              </div>
              <ul className={finale.paths}>
                {(
                  [
                    ['/consultations', copy.pathwayPsychology],
                    ['/schools/languages', copy.pathwayLanguages],
                    ['/schools/training', copy.pathwayTraining],
                  ] as const
                ).map(([href, label], index) => (
                  <li key={href}>
                    <Link href={localizeHref(locale, href)}>
                      <span className={finale.index} aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{label}</span>
                      <span className={finale.arrow} aria-hidden="true">
                        {arrow}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            id="contact"
            className={finale.contact}
            aria-labelledby="home-contact-title"
          >
            <PhotoCard
              photo={homePhotos.courtyard}
              locale={locale}
              className={finale.contactPhoto}
              sizes="(max-width: 640px) 170vw, 100vw"
            />
            <div className={finale.contactInner}>
              <div>
                <p className={styles.eyebrow}>{copy.ctaEyebrow}</p>
                <h2 id="home-contact-title" data-no-split>
                  {copy.ctaTitle}
                </h2>
                <p className={styles.lede}>{copy.ctaBody}</p>
                <ButtonLink
                  href={localizeHref(locale, '/contact')}
                  className={finale.contactButton}
                  size="lg"
                >
                  {copy.startConversation}{' '}
                  <span aria-hidden="true">{arrow}</span>
                </ButtonLink>
              </div>
            </div>
          </section>
        </div>
        <StudyLink locale={locale} />
      </main>
      <SiteFooter />
    </>
  );
}
