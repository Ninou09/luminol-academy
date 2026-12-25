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
            <div className={styles.plate} aria-hidden="true">
              <span />
              <span />
              <span className={styles.plateFace}>
                <i />
              </span>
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
