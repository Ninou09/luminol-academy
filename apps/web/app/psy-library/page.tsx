import { CuratedMedia } from '../../components/curated-media';
import { curatedMedia } from '../../lib/curated-media';
import { ReadingShelf } from '../../components/reading-shelf';
import { HistoryPreference } from '../../components/reading-history';
import { EditorialFilm } from '../../components/cinematic-backdrop';
import { editorialFilms } from '../../lib/editorial-films';
import { GoldAccent } from '../../components/gold-accent';
import { PhotoCard } from '../../components/live-photo';
import { brandSeries } from '../../lib/brand-series-photos';

import { NeuralBrain } from '../../components/neural-brain';
import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Image from 'next/image';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { founderExperience, founderPath } from '../../lib/founder';
import { illustrativePhotoCredit } from '../../lib/people-photos';
import {
  clinicalPathways,
  familyPathways,
  founderProgrammeSource,
} from '../../lib/psychology-library';
import { reviewedProgrammePath } from '../../lib/reviewed-programme-outlines';
import { getRequestLocale } from '../../lib/request-locale';
import {
  visualResourcesCopy,
  visualResourcesPath,
} from '../../lib/visual-resources/copy';
import styles from './page.module.css';

const copy = {
  en: {
    title: 'Psychology Library',
    sections: 'Library sections',
    intro:
      'Explore clinical approaches and family support through reading, visual tools and the teaching topics of clinical psychologist Kheddaoui Fettouma.',
    founder: 'Years of clinical experience',
    profile: 'About the founder',
    catalogue: 'Browse Academy programmes',
    tools: 'Reading and visual tools',
    journal: 'Luminol Journal',
    journalBody: 'Read short articles on psychology in daily life.',
    consultation: 'Psychology consultations',
    consultationBody: 'Find individual, couples and family support.',
    clinical: 'Clinical approaches and practice',
    family: 'Learning and parenting',
    source: 'Based on Kheddaoui Fettouma’s published course outlines.',
    outline: 'View programme',
    act: 'View the Academy’s ACT programme',
    personal: 'See all programmes on her site',
  },
  fr: {
    title: 'Bibliothèque de psychologie',
    sections: 'Rubriques de la bibliothèque',
    intro:
      'Explorez les approches cliniques et l’accompagnement des familles à travers des lectures, des outils visuels et les thèmes enseignés par la psychologue clinicienne Kheddaoui Fettouma.',
    founder: 'Ans d’expérience clinique',
    profile: 'Découvrir la fondatrice',
    catalogue: 'Voir les programmes de l’académie',
    tools: 'Lectures et outils visuels',
    journal: 'Journal Luminol',
    journalBody: 'Lisez des articles courts sur la psychologie au quotidien.',
    consultation: 'Consultations psychologiques',
    consultationBody:
      'Découvrez l’accompagnement individuel, conjugal et familial.',
    clinical: 'Approches et pratique cliniques',
    family: 'Apprentissage et parentalité',
    source: 'D’après les plans de formation publiés par Kheddaoui Fettouma.',
    outline: 'Voir le programme',
    act: 'Voir la formation ACT de l’académie',
    personal: 'Voir toutes les formations sur son site',
  },
  ar: {
    title: 'المكتبة النفسية',
    sections: 'أقسام المكتبة',
    intro:
      'استكشف المقاربات السريرية ودعم الأسرة من خلال قراءات وأدوات بصرية وموضوعات التكوين التي تقدّمها الأخصائية النفسية خداوي فطومة.',
    founder: 'سنة من الخبرة السريرية',
    profile: 'تعرّف على المؤسسة',
    catalogue: 'استعرض برامج الأكاديمية',
    tools: 'قراءات وأدوات بصرية',
    journal: 'مجلة لومينول',
    journalBody: 'اقرأ مقالات قصيرة عن علم النفس في الحياة اليومية.',
    consultation: 'الاستشارات النفسية',
    consultationBody: 'تعرّف على الدعم الفردي والزوجي والأسري.',
    clinical: 'المقاربات والممارسة السريرية',
    family: 'التعلّم والتنشئة',
    source: 'استنادًا إلى محاور التكوين المنشورة على موقع خداوي فطومة.',
    outline: 'عرض البرنامج',
    act: 'اطّلع على برنامج ACT في الأكاديمية',
    personal: 'استعرض جميع الدورات على موقعها',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/psy-library',
    publicSearch['/psy-library'][locale],
  );
}

export default async function PsychologyLibrary() {
  const locale = await getRequestLocale();
  const text = copy[locale];
  const direction = locale === 'ar' ? '←' : '→';
  const resources = [
    {
      title: visualResourcesCopy[locale].title,
      body: visualResourcesCopy[locale].description,
      href: localizeHref(locale, visualResourcesPath),
    },
    {
      title: text.journal,
      body: text.journalBody,
      href: localizeHref(locale, '/journal'),
    },
    {
      title: text.consultation,
      body: text.consultationBody,
      href: localizeHref(locale, '/consultations'),
    },
  ];
  const groups = [
    {
      id: 'clinical-pathways',
      title: text.clinical,
      pathways: clinicalPathways,
      photo: brandSeries.clinical,
    },
    {
      id: 'family-pathways',
      title: text.family,
      pathways: familyPathways,
      photo: brandSeries.learning,
    },
  ];

  return (
    <>
      <SiteHeader locationPathname="/psy-library" />
      <main
        data-edition="psy-library"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <section className={styles.hero} aria-labelledby="library-title">
          <div>
            <p data-kicker>Luminol Academy</p>
            <h1 id="library-title" data-editorial-heading="index">
              {text.title}
            </h1>
            <p>{text.intro}</p>
            <p className={styles.experience}>
              <strong>
                <bdi>{founderExperience}</bdi>
              </strong>{' '}
              {text.founder}
            </p>
            <div className={styles.links}>
              <a href={localizeHref(locale, '/programmes?school=psychology')}>
                {text.catalogue} <span aria-hidden="true">{direction}</span>
              </a>
              <a href={localizeHref(locale, founderPath)}>{text.profile}</a>
            </div>
          </div>
          <EditorialFilm
            className={styles.photo}
            locale={locale}
            film={editorialFilms.library}
            sizes="(max-width: 740px) 92vw, 42vw"
          />
        </section>

        <nav className={styles.sectionNav} aria-label={text.sections}>
          <a href="#library-tools-title">{text.tools}</a>
          {groups.map(({ id, title }) => (
            <a href={`#${id}`} key={id}>
              {title}
            </a>
          ))}
        </nav>
        <ReadingShelf locale={locale} />
        <HistoryPreference locale={locale} />

        <section
          className={styles.section}
          aria-labelledby="library-tools-title"
        >
          <div className={styles.toolsHeading}>
            <h2 id="library-tools-title" data-editorial-heading="index">
              {text.tools}
            </h2>
            <GoldAccent name="bookmark" />
          </div>
          <div className={styles.toolsLayout}>
            <PhotoCard
              photo={brandSeries.reading}
              locale={locale}
              sizes="(max-width: 760px) 92vw, 46vw"
              className={styles.toolsPhoto}
              caption
            />
            <div className={styles.resources}>
              {resources.map((item) => (
                <a
                  data-reveal
                  className={styles.resource}
                  key={item.href}
                  href={item.href}
                >
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <span aria-hidden="true">{direction}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {groups.map(({ id, title, pathways, photo }) => (
          <section key={id} className={styles.section} aria-labelledby={id}>
            <div data-reveal className={styles.pathwayHeading}>
              <div>
                <h2 id={id}>{title}</h2>
                <nav aria-label={title} className={styles.topics}>
                  {pathways.map((entry) => (
                    <a key={entry.slug} href={'#topic-' + entry.slug}>
                      {entry.title[locale]} <span aria-hidden="true">↓</span>
                    </a>
                  ))}
                </nav>
              </div>
              <figure
                className={styles.pathwayPhoto}
                data-media-source={illustrativePhotoCredit.source}
                data-media-license={illustrativePhotoCredit.license}
                data-media-crop="center-46"
                data-brain-study={id === 'clinical-pathways' || undefined}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt[locale]}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 900px) 94vw, 57vw"
                  quality={90}
                />
                {id === 'clinical-pathways' && (
                  <NeuralBrain className={styles.neuralCanvas} />
                )}
              </figure>
            </div>
            <ul className={styles.pathways}>
              {pathways.map((entry) => {
                const isAct = entry.slug === 'act-therapy-techniques-course';
                const href = localizeHref(
                  locale,
                  reviewedProgrammePath(entry.slug),
                );
                return (
                  <li
                    id={'topic-' + entry.slug}
                    data-reveal
                    className={styles.pathway}
                    key={entry.slug}
                  >
                    <h3>{entry.title[locale]}</h3>
                    <p>{entry.summary[locale]}</p>
                    <a
                      href={href}
                      aria-label={`${isAct ? text.act : text.outline} — ${entry.title[locale]}`}
                    >
                      {isAct ? text.act : text.outline}{' '}
                      <span aria-hidden="true">{direction}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <p className={styles.credit}>
          {text.source}{' '}
          <a href={founderProgrammeSource}>
            {text.personal}{' '}
            <span className="external-arrow" aria-hidden="true" />
          </a>
        </p>
        <CuratedMedia
          photos={curatedMedia.library}
          locale={locale}
          title={
            {
              en: 'A place for reading and reflection',
              fr: 'Un espace de lecture et de réflexion',
              ar: 'مساحة للقراءة والتأمّل',
            }[locale]
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
