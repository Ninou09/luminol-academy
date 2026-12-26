import { CuratedMedia } from '../../components/curated-media';
import { curatedMedia } from '../../lib/curated-media';
import { AcademyStory } from '../../components/academy-story';
import { academyArchive as archive } from '../../lib/academy-archive';
import {
  localizeHref,
  localizePathname,
  type Locale,
} from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';

import { FounderGold } from '../../components/founder-gold';
import { GlassIcon } from '../../components/glass-icon';
import { EditorialFilm } from '../../components/cinematic-backdrop';
import { editorialFilms } from '../../lib/editorial-films';
import { FounderJsonLd } from '../../components/founder-json-ld';
import { TeamSection } from '../../components/events-section';
import { founderPath, founderCopy } from '../../lib/founder';
import { founderPhotoCredit, founderPhotos } from '../../lib/founder-photos';
import { PhotoMosaic } from '../../components/photo-mosaic';
import { brandSeries } from '../../lib/brand-series-photos';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { getPublicCopy } from '../../lib/public-localization';
import { getRequestLocale } from '../../lib/request-locale';
import styles from './page.module.css';
import Image from 'next/image';
import { illustrativePhotoCredit } from '../../lib/people-photos';

const valueIcons = [
  'value-depth',
  'value-warmth',
  'value-progress',
  'value-connected',
] as const;

const founderNameByLocale = {
  en: 'Kheddaoui Fettouma',
  fr: 'Kheddaoui Fettouma',
  ar: 'خداوي فطومة',
} as const;

const founderAuthorityByLocale = {
  en: {
    eyebrow: 'Founder-led authority',
    title: 'Experience behind the institution.',
    body: 'Luminol Academy is anchored by founder Kheddaoui Fettouma, an expert therapist with more than 31 years of field experience, and supported by a broader expert team across content and programme delivery.',
    facts: [
      {
        number: '31+',
        title: 'Years of field experience',
        description:
          'Long-term practical experience anchors the psychology division in real human work, not trend-led content alone.',
      },
      {
        number: '01',
        title: 'A recognizable founder voice',
        description:
          'You always know who stands behind the psychology division — and the wider expert team carries the same standards into every programme.',
      },
    ],
    action: 'Start a psychology enquiry',
  },
  fr: {
    eyebrow: 'Une autorité portée par la fondatrice',
    title: 'Une expérience réelle derrière l’institution.',
    body: 'Luminol Academy s’appuie sur sa fondatrice Kheddaoui Fettouma, thérapeute experte avec plus de 31 ans d’expérience de terrain, ainsi que sur une équipe élargie d’experts pour les contenus et les programmes.',
    facts: [
      {
        number: '31+',
        title: 'Années d’expérience de terrain',
        description:
          'Une longue expérience pratique ancre le pôle psychologie dans le travail humain réel, au-delà des tendances de contenu.',
      },
      {
        number: '01',
        title: 'Une voix fondatrice identifiable',
        description:
          'Vous savez toujours qui se tient derrière le pôle psychologie — et l’équipe d’experts porte les mêmes exigences dans chaque programme.',
      },
    ],
    action: 'Commencer une demande en psychologie',
  },
  ar: {
    eyebrow: 'خبرة تقودها المؤسسة',
    title: 'خبرة ميدانية حقيقية وراء المؤسسة.',
    body: 'ترتكز أكاديمية لومينول على خبرة مؤسستها خداوي فطومة، وهي معالجة خبيرة تمتلك أكثر من 31 سنة من الخبرة الميدانية، إلى جانب فريق أوسع من الخبراء في المحتوى وتقديم البرامج.',
    facts: [
      {
        number: '+31',
        title: 'سنة من الخبرة الميدانية',
        description:
          'تمنح الخبرة العملية الطويلة قسم علم النفس أساساً مرتبطاً بالعمل الإنساني الحقيقي، وليس بالمحتوى الرائج فقط.',
      },
      {
        number: '01',
        title: 'صوت مؤسس واضح ومعروف',
        description:
          'تعرف دائمًا من يقف وراء قسم علم النفس، ويحمل فريق الخبراء المعايير نفسها إلى كل برنامج.',
      },
    ],
    action: 'ابدأ طلباً في علم النفس',
  },
} as const satisfies Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    body: string;
    facts: readonly {
      number: string;
      title: string;
      description: string;
    }[];
    action: string;
  }
>;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(locale, '/about', publicSearch['/about'][locale]);
}

const galleryChapters = {
  en: [
    'At the seminar',
    'Inside the classroom',
    'Child psychology',
    'The first sketch',
    'Patterns',
    'Working with shapes',
    'Materials',
    'Painting together',
    'The founder',
    'Certificate presentation',
    'Graduates',
    'Recognising progress',
  ],
  fr: [
    'Au séminaire',
    'En classe',
    'Psychologie de l’enfant',
    'Le premier dessin',
    'Motifs',
    'Les formes',
    'Le matériel',
    'Peindre ensemble',
    'La fondatrice',
    'Remise de certificat',
    'Le groupe diplômé',
    'Reconnaître les progrès',
  ],
  ar: [
    'في الندوة',
    'داخل القاعة',
    'علم نفس الطفل',
    'الرسم الأول',
    'الأنماط',
    'العمل بالأشكال',
    'الأدوات',
    'ورشة الرسم',
    'المؤسّسة',
    'تسليم شهادة',
    'المتخرجون',
    'تقدير التقدّم',
  ],
} as const;
const galleryLabel = {
  en: 'Moments at Luminol',
  fr: 'Moments chez Luminol',
  ar: 'لحظات في لومينول',
} as const satisfies Record<Locale, string>;

export default async function AboutPage() {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).about;
  const introduction = {
    en: 'In Blida and online, Luminol brings together psychology, language learning and professional training.',
    fr: 'À Blida et en ligne, Luminol réunit la psychologie, l’apprentissage des langues et la formation professionnelle.',
    ar: 'تجمع لومينول في البليدة وعبر الإنترنت بين علم النفس وتعلّم اللغات والتكوين المهني.',
  }[locale];
  const founderName = founderNameByLocale[locale];
  const founderAuthority = founderAuthorityByLocale[locale];

  return (
    <>
      <SiteHeader locationPathname="/about" />
      <FounderJsonLd
        name={founderName}
        description={founderAuthority.body}
        href={localizePathname(locale, founderPath)}
      />
      <main
        data-edition="about"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <section
          className={styles.hero}
          aria-labelledby="about-hero-title"
          data-about-hero
        >
          <div className={styles.heroCopy} data-reveal>
            <p data-kicker className={styles.eyebrow}>
              {copy.heroEyebrow}
            </p>
            <h1 id="about-hero-title" data-editorial-heading="hero">
              {publicSearch['/about'][locale].heading}
            </h1>
            <p>{introduction}</p>
          </div>
          <EditorialFilm
            className={styles.heroVisual}
            data-editorial-frame
            locale={locale}
            film={editorialFilms.about}
            sizes="(max-width: 900px) 94vw, 57vw"
          />
        </section>

        <section
          className={`${styles.section} ${styles.origin}`}
          aria-labelledby="about-origin-title"
        >
          <div data-reveal>
            <p data-kicker className={styles.eyebrow}>
              {copy.originEyebrow}
            </p>
            <h2 id="about-origin-title" data-editorial-heading="section">
              {copy.originTitle}
            </h2>
          </div>
          <div className={styles.originCopy} data-reveal>
            <p className={styles.originLede}>{copy.originLede}</p>
            <p>{copy.originBodyOne}</p>
          </div>
        </section>

        <AcademyStory locale={locale} />
        <PhotoMosaic
          label={galleryLabel[locale]}
          chapters={galleryChapters[locale]}
          locale={locale}
          preserveFrame={archive.certificateGroup.src}
          photos={[
            archive.seminar,
            archive.classroom,
            archive.founderTeaching,
            archive.drawing,
            archive.patterns,
            archive.shapes,
            archive.paints,
            archive.painting,
            archive.founder,
            archive.certificateHandover,
            archive.certificateGroup,
            archive.ceremony,
          ]}
        />

        <section
          className={styles.section}
          aria-labelledby="founder-authority-title"
          data-founder-authority
        >
          <div className={styles.founderFeature} data-founder-theme>
            <div className={styles.founderFeatureCopy}>
              <div className={styles.founderHeading}>
                <p data-kicker className={styles.eyebrow}>
                  {founderAuthority.eyebrow}
                </p>
                <FounderGold className={styles.founderAccent} ornate />
              </div>
              <h2 id="founder-authority-title">{founderCopy[locale].name}</h2>
              <p>{founderAuthority.body}</p>
              <div className={styles.founderFacts}>
                {founderAuthority.facts.slice(1).map((fact) => (
                  <div key={fact.title}>
                    <h3>{fact.title}</h3>
                    <p>{fact.description}</p>
                  </div>
                ))}
              </div>
              <div className={styles.founderActions}>
                <ButtonLink href={localizeHref(locale, founderPath)}>
                  {
                    {
                      en: 'Meet the founder',
                      fr: 'Découvrir la fondatrice',
                      ar: 'تعرّف على المؤسسة',
                    }[locale]
                  }
                  <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
                </ButtonLink>
                <ButtonLink
                  href={localizeHref(locale, '/consultations')}
                  variant="secondary"
                >
                  {founderAuthority.action}
                </ButtonLink>
              </div>
            </div>
            <div className={styles.founderPhotoPanel}>
              <div
                className={styles.founderFeaturePhoto}
                data-media-source={founderPhotoCredit.source}
                data-media-license={founderPhotoCredit.license}
                data-media-crop="center-30"
              >
                <Image
                  src={founderPhotos.window.src}
                  alt={founderPhotos.window.alt[locale]}
                  fill
                  sizes="(max-width: 720px) 64vw, 320px"
                />
              </div>
              <div className={styles.founderExperience}>
                <bdi>{founderAuthority.facts[0].number}</bdi>
                <span>{founderAuthority.facts[0].title}</span>
              </div>
            </div>
          </div>
        </section>

        <TeamSection locale={locale} />

        <section className={styles.missionVision}>
          <article aria-labelledby="about-mission-title" data-reveal>
            <div className={styles.missionFrame}>
              <Image
                className={styles.missionPhoto}
                src={brandSeries.mission.src}
                alt=""
                fill
                sizes="(max-width: 900px) 100vw, 50vw"
                aria-hidden="true"
              />
            </div>
            <div className={styles.missionCopy}>
              <span>{copy.missionLabel}</span>
              <h2 id="about-mission-title">{copy.missionTitle}</h2>
              <p>{copy.missionBody}</p>
            </div>
          </article>
          <article aria-labelledby="about-vision-title" data-reveal>
            <div className={styles.missionFrame}>
              <Image
                className={styles.missionPhoto}
                src={brandSeries.vision.src}
                alt=""
                fill
                sizes="(max-width: 900px) 100vw, 50vw"
                aria-hidden="true"
              />
            </div>
            <div className={styles.missionCopy}>
              <span>{copy.visionLabel}</span>
              <h2 id="about-vision-title">{copy.visionTitle}</h2>
              <p>{copy.visionBody}</p>
            </div>
          </article>
        </section>

        <section className={styles.section} aria-labelledby="values-title">
          <div className={styles.sectionHeading} data-reveal>
            <div>
              <p data-kicker className={styles.eyebrow}>
                {copy.valuesEyebrow}
              </p>
              <h2 id="values-title" data-editorial-heading="section">
                {copy.valuesTitle}
              </h2>
            </div>
            <p>{copy.valuesBody}</p>
          </div>
          <div className={styles.valueGrid}>
            {copy.values.map((value, index) => {
              const valueTitleId = `about-value-${value.number}-title`;

              return (
                <article
                  className={styles.valueCard}
                  key={value.number}
                  aria-labelledby={valueTitleId}
                  data-value-card
                  data-reveal
                >
                  <GlassIcon name={valueIcons[index]!} size="sm" />
                  <h3 id={valueTitleId}>{value.title}</h3>
                  <p>{value.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <aside
          data-reveal
          className={styles.schoolGuide}
          aria-labelledby="school-guide-title"
        >
          <h2 id="school-guide-title" data-no-split>
            {getPublicCopy(locale).site.nav.schools}
          </h2>
          <ButtonLink href={localizeHref(locale, '/schools')} size="lg">
            {
              {
                en: 'See all schools',
                fr: 'Voir toutes les écoles',
                ar: 'تصفّح جميع المدارس',
              }[locale]
            }
            <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
          </ButtonLink>
        </aside>

        <section className={styles.cta} aria-labelledby="about-cta-title">
          <div className={styles.ctaText}>
            <p className={`${styles.eyebrow} ${styles.eyebrowLight}`}>
              {copy.ctaEyebrow}
            </p>
            <h2 id="about-cta-title" data-no-split>
              {copy.ctaTitle}
            </h2>
            <p>{copy.ctaBody}</p>
            <ButtonLink href={localizeHref(locale, '/contact')} size="lg">
              {copy.ctaAction}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </ButtonLink>
          </div>
          <figure
            className={styles.ctaMedia}
            data-no-reveal
            data-media-source={illustrativePhotoCredit.source}
            data-media-license={illustrativePhotoCredit.license}
            data-media-crop="center-center"
          >
            <Image
              src={brandSeries.growth.src}
              alt={brandSeries.growth.alt[locale]}
              fill
              sizes="(max-width: 720px) 94vw, 38vw"
            />
          </figure>
        </section>
        <CuratedMedia
          photos={curatedMedia.about}
          locale={locale}
          title={
            {
              en: 'A moment before learning',
              fr: 'Un instant avant d’apprendre',
              ar: 'لحظة قبل التعلّم',
            }[locale]
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
