import { ReadingShelf } from '../../../components/reading-shelf';
import { journalArticles, journalCopy } from '../../../lib/journal';
import {
  clinicalPathways,
  familyPathways,
} from '../../../lib/psychology-library';
import { reviewedProgrammePath } from '../../../lib/reviewed-programme-outlines';
import { getSchools } from '../../../lib/schools';
import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import { buildPublicMetadata } from '../../../lib/public-metadata';
import { getRequestLocale } from '../../../lib/request-locale';
import {
  visualResourcesCopy,
  visualResourcesPath,
} from '../../../lib/visual-resources/copy';
import { getVisualResources } from '../../../lib/visual-resources/data';
import { Atlas } from './atlas';
import styles from './atlas.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    visualResourcesPath,
    visualResourcesCopy[locale],
  );
}

export default async function VisualResourcesPage() {
  const locale = await getRequestLocale();
  const copy = visualResourcesCopy[locale];
  return (
    <>
      <SiteHeader locationPathname="/psy-library/visual-resources" />
      <main
        data-edition="psy-library-visual-resources"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <div className={styles.shell} id="library">
          <header className={styles.intro}>
            <a href={localizeHref(locale, '/psy-library')} data-editorial-link>
              <span aria-hidden="true">{locale === 'ar' ? '→' : '←'}</span>{' '}
              {copy.library}
            </a>
            <span data-kicker>Luminol Academy</span>
            <h1 data-editorial-heading="index">{copy.title}</h1>

            <p>{copy.description}</p>
            <p className={styles.review}>{copy.review}</p>
            <div className={styles.libraryBook} aria-hidden="true">
              <svg viewBox="0 0 360 250" fill="none" focusable="false">
                <ellipse
                  cx="180"
                  cy="214"
                  rx="144"
                  ry="12"
                  className={styles.bookShadow}
                />
                <g
                  className={styles.bookBody}
                  stroke="currentColor"
                  strokeLinejoin="round"
                >
                  <path
                    d="M37 68Q106 46 180 89Q254 46 323 68V198Q250 180 180 219Q110 180 37 198Z"
                    fill="#132a39"
                    strokeWidth="2"
                  />
                  <path
                    d="M51 58Q114 45 180 88Q246 45 309 58L309 184Q246 174 180 211Q114 174 51 184Z"
                    fill="#e8dcc5"
                    strokeWidth="2"
                  />
                  <path
                    d="M180 88V211M67 79Q123 77 163 103M67 94Q123 92 163 118M67 109Q123 107 163 133M67 124Q123 122 163 148M67 139Q123 137 163 163M197 103Q237 77 293 79M197 118Q237 92 293 94M197 133Q237 107 293 109M197 148Q237 122 293 124M197 163Q237 137 293 139"
                    stroke="#9e7b4e"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    className={styles.bookTurn}
                    d="M180 88Q246 45 309 58V184Q246 174 180 211Z"
                    fill="#f3e8d2"
                    stroke="#b48b52"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M168 92V151L180 141L192 151V91"
                    fill="#ad8350"
                    stroke="#d7bb82"
                    strokeWidth="1.2"
                  />
                </g>
                <g
                  className={styles.bookSparkles}
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  <path d="M34 38V54M26 46H42M320 27V49M309 38H331M284 15V27M278 21H290M84 23V39M76 31H92" />
                  <circle cx="18" cy="93" r="2" fill="currentColor" />
                  <circle cx="339" cy="95" r="2" fill="currentColor" />
                </g>
              </svg>
            </div>
          </header>
          <ReadingShelf locale={locale} />
          <Atlas
            locale={locale}
            resources={getVisualResources(locale)}
            links={[
              ...journalArticles.map((article) => ({
                id: article.slug,
                title: article.title[locale],
                description: article.summary[locale],
                label: article.draft
                  ? journalCopy[locale].draft
                  : journalCopy[locale].title,
                href: localizeHref(locale, '/journal/' + article.slug),
              })),
              ...[...clinicalPathways, ...familyPathways].map((item) => ({
                id: item.slug,
                title: item.title[locale],
                description: item.summary[locale],
                label: copy.library,
                href: localizeHref(locale, reviewedProgrammePath(item.slug)),
              })),
              ...Object.values(getSchools(locale)).map((item) => ({
                id: item.slug,
                title: item.name,
                description: item.promise,
                label: 'Luminol Academy',
                href: localizeHref(locale, '/schools/' + item.slug),
              })),
            ]}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
