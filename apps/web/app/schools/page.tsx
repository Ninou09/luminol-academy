import { getPublicEvents } from '../../lib/public-events';
import {
  getCatalogueOutlines,
  getPaidTrainingRows,
} from '../../lib/catalogue-entries';
import { reviewedProgrammePath } from '../../lib/reviewed-programme-outlines';
import { getPublicProgrammes } from '../../lib/sanity';
import { getOutlineVariants, trainingFormat } from '../../lib/catalogue-facts';
import {
  isProgrammeWaitlist,
  normalizeProgrammeDelivery,
  localizeProgrammePublicCopy,
} from '../../lib/programme-presentation';
import { refreshPhotos } from '../../lib/refresh-photos';

import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Image from 'next/image';
import Link from 'next/link';

import { SchoolQuiz } from '../../components/school-quiz';
import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { illustrativePhotoCredit } from '../../lib/people-photos';
import { getPublicCopy } from '../../lib/public-localization';
import { getRequestLocale } from '../../lib/request-locale';
import { schoolQuiz } from '../../lib/school-quiz';
import { getSchools } from '../../lib/schools';
import { schoolReviewPhotos } from '../../lib/school-review-photos';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/schools',
    publicSearch['/schools'][locale],
  );
}

export default async function SchoolsPage() {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale);
  const schools = Object.values(getSchools(locale));
  const quiz = schoolQuiz[locale];
  const photos = {
    psychology: refreshPhotos.homePsych,
    languages: refreshPhotos.homeLanguages,
    training: schoolReviewPhotos.trainingHero,
  };
  const [published, events] = await Promise.all([
    getPublicProgrammes(),
    getPublicEvents(),
  ]);
  const training = getPaidTrainingRows(
    events,
    { query: '' },
    new Date(),
    published,
  );

  return (
    <>
      <SiteHeader locationPathname="/schools" />
      <main
        data-edition="schools"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-editorial-surface
      >
        <section className={styles.hero} aria-labelledby="schools-title">
          <p data-kicker className={styles.eyebrow}>
            {copy.home.schoolsEyebrow}
          </p>
          <h1 id="schools-title" data-editorial-heading="hero">
            {publicSearch['/schools'][locale].heading}
          </h1>

          <p className={styles.lede}>{copy.home.schoolsIntro}</p>
          <a className={styles.guide} href="#school-quiz">
            {quiz.title} <span aria-hidden="true">↓</span>
          </a>
        </section>

        <div className={styles.cards}>
          {schools.map((school) => (
            <article
              data-reveal
              key={school.slug}
              aria-labelledby={`schools-card-${school.slug}`}
              className={`${styles.card} ${styles[school.slug] ?? ''}`}
            >
              <span
                className={styles.cardPhoto}
                data-school-cover={school.slug}
                data-media-source={
                  (photos[school.slug].credit ?? illustrativePhotoCredit).source
                }
                data-media-license={
                  (photos[school.slug].credit ?? illustrativePhotoCredit)
                    .license
                }
                data-media-crop={
                  photos[school.slug].credit?.crop ?? 'center-center'
                }
              >
                <Image
                  src={photos[school.slug].src}
                  alt={photos[school.slug].alt[locale]}
                  fill
                  sizes="(max-width: 900px) 100vw, 33vw"
                  quality={90}
                />
              </span>
              {photos[school.slug].credit && (
                <span className="scene-caption">
                  {photos[school.slug].credit?.label[locale]}
                </span>
              )}
              <div className={styles.cardBody}>
                <span className={styles.number}>{school.number}</span>
                <span aria-hidden="true" data-school-mark={school.slug} />
                <h2 id={`schools-card-${school.slug}`}>{school.name}</h2>
                <span className={styles.promise}>{school.promise}</span>
                <details className={styles.preview}>
                  <summary>
                    {
                      {
                        en: 'Study areas',
                        fr: 'Domaines d’étude',
                        ar: 'مجالات الدراسة',
                      }[locale]
                    }
                  </summary>
                  <span className={styles.tags}>
                    {school.programs.map((program) => (
                      <span key={program.title}>{program.title}</span>
                    ))}
                  </span>
                </details>
                <Link
                  href={localizeHref(locale, `/schools/${school.slug}`)}
                  className={styles.visit}
                  aria-label={quiz.openSchool + ' · ' + school.name}
                >
                  {quiz.openSchool}
                  <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
                </Link>
              </div>
            </article>
          ))}
        </div>

        <section
          id="school-quiz"
          className={styles.quizSection}
          aria-labelledby="school-quiz-title"
        >
          <div className={styles.quizIntro}>
            <p className={styles.eyebrow}>{quiz.eyebrow}</p>
            <h2 id="school-quiz-title" data-editorial-heading="section">
              {quiz.title}
            </h2>
            <p>{quiz.intro}</p>
          </div>
          <SchoolQuiz
            locale={locale}
            schools={schools.map((school) => ({
              slug: school.slug,
              name: school.name,
              promise: school.promise,
              suggestions: [
                ...(published ?? [])
                  .filter((p) => p.school === school.slug)
                  .map((p) => ({
                    title: localizeProgrammePublicCopy(locale, p).title,
                    path: '/programmes/' + p.slug.current,
                    formats: isProgrammeWaitlist(p.slug.current)
                      ? []
                      : [normalizeProgrammeDelivery(p.delivery) ?? ''],
                  })),
                ...training
                  .filter((row) => row.school === school.slug)
                  .map(({ event }) => ({
                    title: event.title[locale],
                    path: event.pageHref ?? '/programmes?school=' + school.slug,
                    formats: [trainingFormat(event) ?? ''],
                  })),
                ...getCatalogueOutlines(
                  { school: school.slug, query: '' },
                  published,
                ).map((entry) => ({
                  title: entry.title[locale],
                  path: reviewedProgrammePath(entry.slug),
                  formats: getOutlineVariants(entry.slug, locale).map(
                    (v) => v.mode,
                  ),
                })),
              ],
            }))}
          />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
