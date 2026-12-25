import { illustrativePhotoCredit } from '../../../lib/people-photos';
import {
  buildLanguageAlternates,
  getOpenGraphLocale,
  localizeHref,
  localizePathname,
} from '@luminol/localization';
import { ButtonLink } from '@luminol/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import {
  journalArticles,
  journalAuthor,
  journalCopy,
} from '../../../lib/journal';
import { getRequestLocale } from '../../../lib/request-locale';
import { serializeJsonLd } from '../../../lib/structured-data';
import { resolvePublicSiteOrigin } from '../../../lib/site-url';
import styles from '../journal.module.css';

type Props = { params: Promise<{ slug: string }> };

function findArticle(slug: string) {
  return journalArticles.find((article) => article.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const article = findArticle(slug);
  if (!article) return {};
  const path = `/journal/${article.slug}`;
  return {
    title: article.title[locale],
    description: article.summary[locale],
    alternates: {
      canonical: localizePathname(locale, path),
      languages: buildLanguageAlternates(path),
    },
    // Drafts stay out of search results until Luminol approves them.
    ...(article.draft ||
    process.env.VERCEL_ENV === 'preview' ||
    process.env.LUMINOL_PUBLIC_NOINDEX === '1'
      ? { robots: { index: false, follow: true } }
      : {}),
    openGraph: {
      title: article.title[locale],
      description: article.summary[locale],
      siteName: 'Luminol Academy',
      locale: getOpenGraphLocale(locale),
      type: 'article',
      url: localizePathname(locale, path),
      publishedTime: article.date,
      modifiedTime: article.updatedAt,
      images: [article.cover],
    },
  };
}

export default async function JournalArticlePage({ params }: Props) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const article = findArticle(slug);
  if (!article) notFound();
  const copy = journalCopy[locale];
  const resourceSection =
    article.slug === 'small-rituals-with-teenagers'
      ? '#family-pathways'
      : '#library-tools-title';
  const resourceCopy = {
    en: [
      'Related resources',
      'Explore learning resources in the Psychology Library',
    ],
    fr: [
      'Ressources liées',
      'Explorer les ressources de la Bibliothèque de psychologie',
    ],
    ar: ['موارد ذات صلة', 'استكشف مواد التعلّم في المكتبة النفسية'],
  }[locale];
  const origin = resolvePublicSiteOrigin();
  const canonical = new URL(
    localizePathname(locale, `/journal/${article.slug}`),
    origin,
  ).href;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title[locale],
    description: article.summary[locale],
    datePublished: article.date,
    dateModified: article.updatedAt,
    inLanguage: locale,
    image: new URL(article.articleImage.src, origin).href,
    mainEntityOfPage: canonical,
    author: {
      '@type': 'Person',
      '@id': `${origin}/#founder-kheddaoui-fettouma`,
      name: journalAuthor[locale].name,
      url: new URL(localizePathname(locale, '/about/founder'), origin).href,
    },
    publisher: {
      '@type': 'EducationalOrganization',
      '@id': `${origin}/#organization`,
      name: 'Luminol Academy',
    },
  };

  return (
    <>
      {!article.draft && (
        <script
          data-journal-jsonld
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      )}
      <SiteHeader
        locationIndexable={!article.draft}
        locationDetail={[
          {
            href: '/journal',
            label: { en: 'Journal', fr: 'Journal', ar: 'المجلة' }[locale],
          },
          { href: `/journal/${article.slug}`, label: article.title[locale] },
        ]}
      />
      <main
        data-edition="journal-slug"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <article className={styles.article} aria-labelledby="article-title">
          <header className={styles.articleHeader}>
            <div>
              <Link
                className={styles.back}
                href={localizeHref(locale, '/journal')}
              >
                <span aria-hidden="true">{locale === 'ar' ? '→' : '←'}</span>{' '}
                {copy.back}
              </Link>
              <p className={styles.meta} data-editorial-metadata>
                {article.draft ? (
                  <span className={styles.draft}>{copy.draft}</span>
                ) : null}
                <span>
                  {journalAuthor[locale].label} {journalAuthor[locale].name}
                </span>
                <time dateTime={article.date}>{article.date}</time>
                <span>
                  {article.minutes} {copy.minutes}
                </span>
              </p>
              <h1 id="article-title" data-editorial-heading="index">
                {article.title[locale]}
              </h1>
              <p className={styles.lede}>{article.summary[locale]}</p>
            </div>
            <figure
              data-no-reveal
              data-media-source={
                (article.articleImage.credit ?? illustrativePhotoCredit).source
              }
              data-media-license={
                (article.articleImage.credit ?? illustrativePhotoCredit).license
              }
              data-media-crop={
                article.articleImage.credit?.crop ?? 'center-center'
              }
              className={styles.articleCover}
              data-editorial-frame
            >
              <Image
                src={article.articleImage.src}
                alt={article.articleImage.alt[locale]}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 46vw"
              />
            </figure>
          </header>
          <div className={styles.reading}>
            <nav className={styles.contents} aria-labelledby="story-contents">
              <h2 id="story-contents">
                {
                  {
                    en: 'In this article',
                    fr: 'Dans cet article',
                    ar: 'في هذا المقال',
                  }[locale]
                }
              </h2>
              <ol>
                {article.sections.map((section, index) => (
                  <li key={section.heading.en}>
                    <a href={'#section-' + index}>
                      <span aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {section.heading[locale]}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <div>
              {article.sections.map((section, index) => (
                <section
                  data-reveal
                  id={'section-' + index}
                  key={section.heading.en}
                  className={styles.articleSection}
                >
                  <h2>{section.heading[locale]}</h2>
                  <p>{section.body[locale]}</p>
                </section>
              ))}
              {article.school === 'psychology' && (
                <aside
                  className={styles.related}
                  aria-labelledby="article-related"
                >
                  <h2 id="article-related">{resourceCopy[0]}</h2>
                  <Link
                    href={localizeHref(
                      locale,
                      `/psy-library${resourceSection}`,
                    )}
                  >
                    {resourceCopy[1]}{' '}
                    <span aria-hidden="true">
                      {locale === 'ar' ? '←' : '→'}
                    </span>
                  </Link>
                </aside>
              )}
              <p className={styles.disclaimer}>{copy.disclaimer}</p>
            </div>
          </div>
          <aside data-reveal className={styles.cta}>
            <h2>{copy.ctaTitle}</h2>
            <p>{copy.ctaBody}</p>
            <ButtonLink href={localizeHref(locale, '/contact')} size="lg">
              {copy.ctaButton}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </ButtonLink>
          </aside>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
