import { GoldWeave } from '../../../components/gold-weave';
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
      <SiteHeader />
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
            <h1 data-editorial-heading="index">{copy.title}</h1>
            <GoldWeave form="bloom" />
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
          <Atlas locale={locale} resources={getVisualResources(locale)} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
