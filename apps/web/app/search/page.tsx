import { localizeHref } from '@luminol/localization';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '../../components/site-shell';
import { discoverCopy } from '../../lib/discover-copy';
import { journalArticles } from '../../lib/journal';
import { localizeProgrammePublicCopy } from '../../lib/programme-presentation';
import { getRequestLocale } from '../../lib/request-locale';
import { getPublicProgrammes } from '../../lib/sanity';
import { visualResourcesCopy } from '../../lib/visual-resources/copy';
import { getVisualResources } from '../../lib/visual-resources/data';
import {
  foldSearch,
  resourceSearchScore,
} from '../../lib/visual-resources/search';
import styles from './search.module.css';

export const metadata = { robots: { index: false, follow: true } };
type Result = {
  title: string;
  description: string;
  path: string;
  text?: string;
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
  const publications = query.length >= 2 ? await getPublicProgrammes() : null;
  const groups: { title: string; results: Result[] }[] = [
    {
      title: copy.courses,
      results: (publications ?? []).map((programme) => {
        const { title, summary } = localizeProgrammePublicCopy(
          locale,
          programme,
        );
        return {
          title,
          description: summary,
          path: `/programmes/${programme.slug.current}`,
        };
      }),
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
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <h1>{copy.search}</h1>
        <form
          className={styles.form}
          role="search"
          action={localizeHref(locale, '/search')}
        >
          <label>
            {copy.query}
            <input
              type="search"
              name="q"
              defaultValue={query}
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <button type="submit">{copy.submit}</button>
        </form>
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
                  <p>{item.description}</p>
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
