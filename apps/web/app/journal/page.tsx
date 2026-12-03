import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Image from 'next/image';
import Link from 'next/link';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { journalArticles, journalCopy } from '../../lib/journal';
import { illustrativePhotoCredit } from '../../lib/people-photos';
import { getRequestLocale } from '../../lib/request-locale';
import styles from './journal.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/journal',
    publicSearch['/journal'][locale],
  );
}

export default async function JournalPage() {
  const locale = await getRequestLocale();
  const copy = journalCopy[locale];
  const published = journalArticles.filter(({ draft }) => !draft);
  const empty = {
    en: [
      'New articles will appear here after editorial review.',
      'Explore the Psychology Library',
    ],
    fr: [
      'De nouveaux articles paraîtront ici après validation éditoriale.',
      'Découvrir la bibliothèque de psychologie',
    ],
    ar: [
      'تُنشر المقالات الجديدة هنا بعد مراجعتها تحريرياً.',
      'استكشف مكتبة علم النفس',
    ],
  }[locale];

  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className={styles.page}>
        <section className={styles.hero} aria-labelledby="journal-title">
          <p className={styles.eyebrow}>{copy.eyebrow}</p>
          <h1 id="journal-title">{publicSearch['/journal'][locale].heading}</h1>
          <p className={styles.lede}>{copy.heroBody}</p>
        </section>

        <section className={styles.edition} data-paper aria-label={copy.title}>
          {published.length === 0 && (
            <div className={styles.empty}>
              <p>{empty[0]}</p>
              <Link href={localizeHref(locale, '/psy-library')}>
                {empty[1]}{' '}
                <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
              </Link>
            </div>
          )}
          <ul className={styles.editionGrid}>
            {published.map((article) => (
              <li key={article.slug}>
                <Link
                  href={localizeHref(locale, `/journal/${article.slug}`)}
                  className={styles.card}
                >
                  <span
                    className={styles.cardImage}
                    data-media-source={illustrativePhotoCredit.source}
                    data-media-license={illustrativePhotoCredit.license}
                    data-media-crop="center-center"
                  >
                    <Image
                      src={article.cover}
                      alt={article.coverAlt[locale]}
                      fill
                      sizes="(max-width: 700px) 86vw, (max-width: 1080px) 46vw, (max-width: 1280px) 30vw, 400px"
                    />
                  </span>
                  <div className={styles.storyBody}>
                    <span className={styles.meta}>
                      <span>
                        {article.minutes} {copy.minutes}
                      </span>
                    </span>
                    <h3>{article.title[locale]}</h3>
                    <span className={styles.summary}>
                      {article.summary[locale]}
                    </span>
                    <b className={styles.read}>
                      {copy.read}{' '}
                      <span aria-hidden="true">
                        {locale === 'ar' ? '←' : '→'}
                      </span>
                    </b>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
