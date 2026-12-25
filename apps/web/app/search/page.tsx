import { SearchField } from './search-field';
import { publicSearch } from '../../lib/public-seo';
import { brandSeries } from '../../lib/brand-series-photos';
import { PhotoCard } from '../../components/live-photo';
import { localizeHref } from '@luminol/localization';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '../../components/site-shell';
import {
  catalogueOutlineHref,
  getCatalogueOutlines,
  getPaidTrainingRows,
} from '../../lib/catalogue-entries';
import { comparisonHref, shortlistCopy } from '../../lib/comparison-selection';
import { getPublicEvents } from '../../lib/public-events';
import { discoverCopy } from '../../lib/discover-copy';
import { journalArticles, journalCopy } from '../../lib/journal';
import { localizeProgrammePublicCopy } from '../../lib/programme-presentation';
import { canonicalReviewedProgrammeSlug } from '../../lib/reviewed-programme-outlines';
import { getRequestLocale } from '../../lib/request-locale';
import { getPublicProgrammes } from '../../lib/sanity';
import { visualResourcesCopy } from '../../lib/visual-resources/copy';
import { getVisualResources } from '../../lib/visual-resources/data';
import {
  foldSearch,
  resourceSearchScore,
} from '../../lib/visual-resources/search';
import styles from './search.module.css';

export async function generateMetadata() {
  const locale = await getRequestLocale();
  return {
    title: discoverCopy[locale].search,
    robots: { index: false, follow: true },
  };
}
type Result = {
  title: string;
  description: string;
  path: string;
  text?: string;
  programmeSlug?: string;
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [locale, params] = await Promise.all([
    getRequestLocale(),
    searchParams,
  ]);
  const copy = discoverCopy[locale];
  const query =
    typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const [publications, events] = await Promise.all([
    getPublicProgrammes(),
    getPublicEvents(),
  ]);
  const groups: { title: string; results: Result[] }[] = [
    {
      title: copy.courses,
      results: [
        ...(publications ?? []).map((programme) => {
          const { title, summary } = localizeProgrammePublicCopy(
            locale,
            programme,
          );
          return {
            title,
            description: summary,
            path: catalogueOutlineHref(programme.slug.current),
            programmeSlug: canonicalReviewedProgrammeSlug(
              programme.slug.current,
            ),
          };
        }),
        ...getCatalogueOutlines({ query: '' }, publications).map((entry) => ({
          title: entry.title[locale],
          description: entry.summary[locale],
          path: catalogueOutlineHref(entry.slug),
          text: foldSearch(
            [
              ...Object.values(entry.title),
              ...Object.values(entry.summary),
              ...Object.values(entry.modules).flat(),
            ].join(' '),
          ),
          programmeSlug: entry.slug,
        })),
        ...getPaidTrainingRows(
          events,
          { query: '' },
          new Date(),
          publications,
        ).map(({ event }) => ({
          title: event.title[locale],
          description: event.audience?.[locale] ?? '',
          path: `/programmes?${new URLSearchParams({ q: event.title[locale] })}`,
          text: foldSearch(
            [
              ...Object.values(event.title),
              ...Object.values(event.audience ?? {}),
            ].join(' '),
          ),
          programmeSlug: event.id,
        })),
      ],
    },
    {
      title: copy.journal,
      results: journalArticles
        .filter(({ draft }) => !draft)
        .map((article) => ({
          title: article.title[locale],
          description: article.summary[locale],
          path: `/journal/${article.slug}`,
        })),
    },
    {
      title: copy.atlas,
      results: getVisualResources(locale).map((item) => ({
        title: item.title,
        description: item.subtitle,
        path: `/psy-library/visual-resources?resource=${item.id}`,
        text: item.searchText,
      })),
    },
    {
      title: {
        en: 'Academy pages',
        fr: 'Pages de l’académie',
        ar: 'صفحات الأكاديمية',
      }[locale],
      results: Object.entries(publicSearch).map(([path, labels]) => ({
        title: labels[locale].title,
        description: labels[locale].description,
        path,
      })),
    },
  ];
  const folded = foldSearch(query);
  const hits =
    query.length >= 2 && folded
      ? groups
          .map(({ title, results }) => ({
            title,
            results: results
              .map((item) => ({
                item,
                score: resourceSearchScore(
                  item.text ?? foldSearch(`${item.title} ${item.description}`),
                  item.title,
                  folded,
                ),
              }))
              .filter(({ score }) => score > 0)
              .sort((a, b) => b.score - a.score)
              .slice(0, 12)
              .map(({ item }) => item),
          }))
          .filter((group) => group.results.length)
      : [];

  return (
    <>
      <SiteHeader locationPathname="/search" />
      <main
        data-edition="search"
        id="main-content"
        tabIndex={-1}
        className={styles.main}
      >
        <section className={styles.hero} aria-labelledby="search-title">
          <div className={styles.heroContent}>
            <p data-kicker>Luminol Academy</p>
            <h1 id="search-title" data-editorial-heading="hero">
              {copy.search}
            </h1>
            <p className={styles.intro}>
              {
                {
                  en: 'Explore courses, psychology resources and journal stories across the academy.',
                  fr: 'Explorez les formations, ressources en psychologie et articles de l’académie.',
                  ar: 'اكتشف الدورات وموارد علم النفس ومقالات الأكاديمية.',
                }[locale]
              }
            </p>
            <SearchField
              key={query}
              locale={locale}
              query={query}
              entries={[
                ...groups.flatMap((group) =>
                  group.results.map(({ title, description, path, text }) => ({
                    title,
                    group: group.title,
                    href: localizeHref(locale, path),
                    text: text ?? foldSearch(title + ' ' + description),
                  })),
                ),
                ...journalArticles
                  .filter((article) => article.draft)
                  .map((article) => ({
                    group: copy.journal + ' · ' + journalCopy[locale].draft,
                    title: article.title[locale],
                    text: foldSearch(
                      article.title[locale] + ' ' + article.summary[locale],
                    ),
                    href: localizeHref(locale, '/journal/' + article.slug),
                  })),
              ]}
            />
          </div>
          <PhotoCard
            photo={brandSeries.search}
            locale={locale}
            sizes="(max-width: 800px) 90vw, 42vw"
            className={styles.searchPhoto}
            priority
          />
        </section>
        {query.length >= 2 && hits.length === 0 && <p>{copy.empty}</p>}
        {hits.map((group) => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            {group.title === copy.atlas && (
              <p>{visualResourcesCopy[locale].review}</p>
            )}
            <ul className={styles.results}>
              {group.results.map((item) => (
                <li key={item.path}>
                  <Link href={localizeHref(locale, item.path)}>
                    {item.title}
                  </Link>
                  {item.description && <p>{item.description}</p>}
                  {item.programmeSlug && (
                    <Link
                      href={comparisonHref(locale, [item.programmeSlug])}
                      prefetch={false}
                      aria-label={`${shortlistCopy[locale].compare} · ${item.title}`}
                    >
                      {shortlistCopy[locale].compare}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
