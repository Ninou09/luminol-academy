import { FounderPhotoReveal } from '../../../components/founder-photo-reveal';
import { FounderAudio } from '../../../components/founder-audio';
import { founderNarration } from '../../../lib/founder-narration';
import { founderGreeting } from '../../../lib/founder-greeting';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../../lib/public-metadata';
import { publicSearch } from '../../../lib/public-seo';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';

import { localizePathname } from '@luminol/localization';

import { AcademyLogo } from '../../../components/academy-logo';
import { FounderTraining } from '../../../components/founder-training';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import {
  founderContact,
  founderExperience,
  founderCopy,
  founderJourney,
  founderPath,
  founderEditorialPortrait,
  founderWebsite,
} from '../../../lib/founder';
import { academyArchive } from '../../../lib/academy-archive';
import { founderPhotoCredit, founderPhotos } from '../../../lib/founder-photos';
import { getRequestLocale } from '../../../lib/request-locale';
import {
  buildFounderJsonLd,
  serializeJsonLd,
} from '../../../lib/structured-data';
import styles from './page.module.css';

const contactLabels = {
  en: { email: 'Email', phone: 'Phone' },
  fr: { email: 'E-mail', phone: 'Téléphone' },
  ar: { email: 'البريد الإلكتروني', phone: 'الهاتف' },
} as const;

const editorialCopy = {
  en: {
    title: 'Explore the subjects she teaches',
    body: 'Find her published course outlines on clinical approaches, child development and family support in the Psychology Library.',
    action: 'Explore the Psychology Library',
    explore: 'Continue exploring',
    psychology: 'Psychology programmes',
    approach: 'Our approach',
    consultations: 'Consultations',
    foundation: 'Academy founded',
    academic: 'Academic background',
  },
  fr: {
    title: 'Découvrir les sujets qu’elle enseigne',
    body: 'La Bibliothèque de psychologie rassemble ses plans de cours publiés sur les approches cliniques, le développement de l’enfant et l’accompagnement des familles.',
    action: 'Explorer la Bibliothèque de psychologie',
    explore: 'Poursuivre la découverte',
    psychology: 'Programmes de psychologie',
    approach: 'Notre approche',
    consultations: 'Consultations',
    foundation: 'Fondation de l’académie',
    academic: 'Parcours universitaire',
  },
  ar: {
    title: 'تعرّف على الموضوعات التي تدرّسها',
    body: 'تجد في المكتبة النفسية محاور دوراتها المنشورة حول المقاربات العيادية ونمو الطفل ودعم الأسرة.',
    action: 'استكشف المكتبة النفسية',
    explore: 'واصل الاستكشاف',
    psychology: 'برامج علم النفس',
    approach: 'مقاربتنا',
    consultations: 'الاستشارات',
    foundation: 'تأسيس الأكاديمية',
    academic: 'المسار الجامعي',
  },
} as const;

/** A lightweight illuminated-manuscript motif, independent of WebGL. */
function GildedFlourish({ className }: { className: string | undefined }) {
  return (
    <svg
      className={className}
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g
        stroke="currentColor"
        strokeWidth="0.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 151V23Q5 5 23 5h128M12 128V28Q12 12 28 12h100" />
        <path d="M12 92C18 51 24 28 64 18C87 12 105 13 140 7M7 140C13 105 12 87 18 64C28 24 51 18 92 12" />
        <path d="M15 72C18 39 48 27 68 23C47 43 45 63 22 70C17 58 28 42 46 36M72 15C39 18 27 48 23 68C43 47 63 45 70 22C58 17 42 28 36 46" />
        <path d="M18 105C35 86 31 69 50 58C69 47 82 49 103 16M105 18C86 35 69 31 58 50C47 69 49 82 16 103" />
        <path d="M44 44Q64 38 82 20Q75 53 53 75Q38 64 44 44Z" />
        <path d="M44 44Q64 64 75 53M53 75Q62 47 82 20" />
        <path d="M40 95Q44 77 57 77Q56 90 40 95ZM95 40Q77 44 77 57Q90 56 95 40Z" />
      </g>
      <g fill="currentColor">
        <circle cx="12" cy="12" r="2.1" />
        <circle cx="33" cy="33" r="1.7" />
        <circle cx="56" cy="56" r="1.6" />
        <path d="M19 119l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM119 19l5 2 2 5 2-5 5-2-5-2-2-5-2 5z" />
      </g>
    </svg>
  );
}

function GoldDivider() {
  return (
    <span className={styles.goldDivider} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/about/founder',
    publicSearch['/about/founder'][locale],
    { profileImage: founderEditorialPortrait.src },
  );
}

export default async function FounderPage() {
  const locale = await getRequestLocale();
  const copy = founderCopy[locale];
  const journey = founderJourney[locale];
  const editorial = editorialCopy[locale];
  const { props: mobilePortrait } = getImageProps({
    ...founderPhotos.vertical,
    alt: founderPhotos.vertical.alt[locale],
    sizes: '(max-width: 600px) 92vw, 560px',
    quality: 90,
  });
  const { '@context': context, ...person } = buildFounderJsonLd({
    name: copy.name,
    description: copy.intro,
    href: localizePathname(locale, founderPath),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': context,
            '@type': 'ProfilePage',
            url: person.url,
            mainEntity: {
              ...person,
              image: new URL(founderEditorialPortrait.src, person.url).href,
              sameAs: [founderWebsite],
            },
          }),
        }}
      />
      <SiteHeader founderTheme locationPathname="/about/founder" />
      <main
        data-edition="about-founder"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-founder-theme
      >
        <FounderPhotoReveal />
        <section
          className={styles.hero}
          aria-labelledby="founder-title"
          data-founder-portrait-edition
        >
          <GildedFlourish className={styles.heroCornerStart} />
          <GildedFlourish className={styles.heroCornerEnd} />
          <div className={styles.intro}>
            <p data-kicker className={styles.role}>
              {copy.role}
            </p>
            <h1 id="founder-title" data-editorial-heading="hero">
              {copy.name}
            </h1>
            <GoldDivider />
            <p>{copy.intro}</p>
            <div className={styles.introActions}>
              <a className={styles.cta} href={founderWebsite}>
                {copy.website} <span aria-hidden="true">↗</span>
              </a>
              <div className={styles.foundingMark}>
                <bdi>2019</bdi>
                <span>{editorial.foundation}</span>
              </div>
            </div>
          </div>
          <figure
            className={styles.portrait}
            data-editorial-frame
            data-founder-portrait-frame
            data-media-source={founderEditorialPortrait.source}
            data-media-crop="desktop-full-mobile-right"
          >
            <Image
              src={founderEditorialPortrait.src}
              alt={copy.name}
              fill
              priority
              quality={90}
              sizes="(max-width: 600px) 135vw, (max-width: 760px) 92vw, (max-width: 1200px) 94vw, 1152px"
            />
            <figcaption>
              <strong>
                <bdi>{founderExperience}</bdi>
              </strong>
              <span>{copy.years}</span>
            </figcaption>
          </figure>
        </section>
        <nav className={styles.chapters} aria-label={journey.navigation}>
          {(
            [
              ['founder-career', journey.career],
              ['founder-education', editorial.academic],
              ['founder-training-title', journey.training],
              ['founder-contact', journey.contact],
            ] as const
          ).map(([id, label], index) => (
            <a key={id} href={`#${id}`}>
              <span className={styles.chapterNumber} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <div className={styles.details}>
          <section
            className={styles.careerChapter}
            aria-labelledby="founder-career"
            data-reveal
          >
            <div className={styles.chapterText}>
              <h2 id="founder-career">{copy.career}</h2>
              <p>{copy.careerBody}</p>
              <FounderAudio
                locale={locale}
                narration={founderNarration[locale]}
                recording={
                  founderGreeting
                    ? {
                        file: founderGreeting.file,
                        transcript: founderGreeting.transcripts[locale],
                      }
                    : null
                }
              />
            </div>
            <figure
              className={styles.studyPhoto}
              data-media-source={academyArchive.ceremony.credit?.source}
              data-media-license={academyArchive.ceremony.credit?.license}
              data-media-crop="full-frame"
              data-founder-archive-photo
              data-founder-photo-reveal
            >
              <Image
                src={academyArchive.ceremony.src}
                alt={academyArchive.ceremony.alt[locale]}
                fill
                unoptimized
                sizes="(max-width: 760px) 90vw, (max-width: 1200px) 46vw, 560px"
              />
              <GildedFlourish className={styles.photoOrnament} />
            </figure>
          </section>
          <section
            className={styles.educationChapter}
            aria-labelledby="founder-education"
            data-reveal
          >
            <div className={styles.chapterText}>
              <h2 id="founder-education">{journey.title}</h2>
              <ol className={styles.timeline}>
                {journey.entries.map(({ year, title, detail }, index) => (
                  <li key={year}>
                    <details name="founder-milestones" open={index === 0}>
                      <summary>
                        <span className={styles.year}>{year}</span>
                        <span>{title}</span>
                      </summary>
                      <p>{detail}</p>
                    </details>
                  </li>
                ))}
              </ol>
            </div>
            <figure
              className={styles.milestonePhoto}
              data-media-source={founderPhotos.milestones.credit.source}
              data-media-license={founderPhotos.milestones.credit.license}
              data-media-crop={founderPhotos.milestones.credit.crop}
              data-founder-photo-reveal
            >
              <Image
                src={founderPhotos.milestones.src}
                alt={founderPhotos.milestones.alt[locale]}
                fill
                quality={90}
                sizes="(max-width: 760px) 90vw, (max-width: 1200px) 46vw, 560px"
              />
            </figure>
          </section>
        </div>
        <FounderTraining locale={locale} />
        <section
          className={styles.editorialPortrait}
          aria-labelledby="founder-editorial-title"
        >
          <div className={styles.editorialCopy}>
            <GildedFlourish className={styles.editorialCorner} />
            <AcademyLogo className={styles.signature ?? ''} />
            <h2 id="founder-editorial-title">{editorial.title}</h2>
            <p>{editorial.body}</p>
            <Link
              className={styles.editorialLink}
              href={localizePathname(locale, '/psy-library')}
            >
              {editorial.action}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </Link>
            <nav className={styles.exploreLinks} aria-label={editorial.explore}>
              <p>{editorial.explore}</p>
              <ul>
                {(
                  [
                    ['/schools/psychology', editorial.psychology],
                    ['/approach', editorial.approach],
                    ['/consultations', editorial.consultations],
                  ] as const
                ).map(([path, label]) => (
                  <li key={path}>
                    <Link href={localizePathname(locale, path)}>
                      {label}
                      <span aria-hidden="true">
                        {locale === 'ar' ? '←' : '→'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <figure
            className={styles.editorialPhoto}
            data-no-reveal
            data-media-source={founderPhotoCredit.source}
            data-media-license={founderPhotoCredit.license}
            data-media-crop="wide-right-and-vertical"
            data-founder-photo-reveal
          >
            <picture>
              <source
                media="(max-width: 600px)"
                srcSet={mobilePortrait.srcSet}
                sizes={mobilePortrait.sizes}
              />
              <Image
                src={founderPhotos.wide.src}
                alt={founderPhotos.wide.alt[locale]}
                fill
                quality={90}
                sizes="(max-width: 600px) 90vw, (max-width: 760px) 135vw, (max-width: 1200px) 90vw, 1100px"
              />
            </picture>
          </figure>
        </section>
        <section className={styles.contact} aria-labelledby="founder-contact">
          <div className={styles.contactIdentity}>
            <figure
              className={styles.contactPhoto}
              data-no-reveal
              data-media-source={founderPhotoCredit.source}
              data-media-license={founderPhotoCredit.license}
              data-media-crop="right-portrait"
              data-founder-photo-reveal
            >
              <Image
                src={founderPhotos.academy.src}
                alt={founderPhotos.academy.alt[locale]}
                fill
                quality={90}
                sizes="(max-width: 480px) 200px, 290px"
              />
            </figure>
            <div>
              <h2 id="founder-contact">{copy.contact}</h2>
              <p>{copy.role}</p>
            </div>
          </div>
          <address>
            <a href={`mailto:${founderContact.email}`}>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <span>
                <strong>{contactLabels[locale].email}</strong>
                <span dir="ltr">{founderContact.email}</span>
              </span>
            </a>
            <a href={`tel:${founderContact.phone}`}>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M7 3H4a1 1 0 0 0-1 1c0 9 8 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2c-3-1-6-4-7-7l2-2z" />
              </svg>
              <span>
                <strong>{contactLabels[locale].phone}</strong>
                <span dir="ltr">{founderContact.phoneDisplay}</span>
              </span>
            </a>
            <a href={`https://wa.me/${founderContact.phone.slice(1)}`}>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M20.5 11.5a8.5 8.5 0 0 1-12.7 7.4L4 20l1.1-3.8A8.5 8.5 0 1 1 20.5 11.5Z" />
                <path d="M9 8.2c-.8.3-.7 1.6 0 2.7 1 1.6 2.3 2.9 3.9 3.4 1.3.4 2.3 0 2.5-.7l-1.8-1.1-.8.8c-1.3-.5-2.4-1.5-3-2.9l.6-.7-.8-1.8Z" />
              </svg>
              <span>
                <strong>WhatsApp</strong>
              </span>
            </a>
          </address>
        </section>
      </main>
      <SiteFooter founderTheme />
    </>
  );
}
