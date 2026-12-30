import { eventRegistrationHref } from '../../../lib/native-waitlist.server';
import { localizeHref } from '@luminol/localization';
import Image from 'next/image';
import Link from 'next/link';
import { ShortlistTray } from '../../../components/programme-shortlist';
import {
  catalogueDate,
  catalogueFactsCopy,
  publishedCohortDate,
  getOutlineAudience,
  getOutlineVariants,
  teachingHours,
  trainingFormat,
} from '../../../lib/catalogue-facts';
import {
  comparisonHref,
  comparisonLimit,
} from '../../../lib/comparison-selection';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import {
  academyArchive,
  academyArchiveLabel,
} from '../../../lib/academy-archive';
import {
  catalogueOutlineHref,
  getCatalogueOutlines,
  getPaidTrainingRows,
} from '../../../lib/catalogue-entries';
import { discoverCopy } from '../../../lib/discover-copy';
import { eventsCopy } from '../../../lib/events';
import { isPublicProgrammeSlug } from '../../../lib/programme-detail';
import { canonicalReviewedProgrammeSlug } from '../../../lib/reviewed-programme-outlines';
import { localizeProgrammeViewAction } from '../../../lib/programme-presentation';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammeDetailContent,
  localizeProgrammePublicCopy,
  localizeProgrammeWaitlistLabel,
} from '../../../lib/programme-presentation';
import { getPublicEvents } from '../../../lib/public-events';
import { getRequestLocale } from '../../../lib/request-locale';
import { getPublicProgrammes } from '../../../lib/sanity';
import { getSchools } from '../../../lib/schools';
import { comparisonCopy } from './copy';
import styles from './page.module.css';

export async function generateMetadata() {
  const locale = await getRequestLocale();
  return {
    title: discoverCopy[locale].compare,
    robots: { index: false, follow: true },
  };
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ programme?: string | string[] }>;
}) {
  const [locale, params, programmes, events] = await Promise.all([
    getRequestLocale(),
    searchParams,
    getPublicProgrammes(),
    getPublicEvents(),
  ]);
  const copy = discoverCopy[locale];
  const text = comparisonCopy[locale];
  const schools = getSchools(locale);
  const route = localizeHref(locale, '/programmes/compare');
  const catalogue = localizeHref(locale, '/programmes');
  const published = (programmes ?? []).map((programme) => ({
    ...localizeProgrammePublicCopy(locale, programme),
    slug: canonicalReviewedProgrammeSlug(programme.slug.current),
    school: programme.school,
    href: localizeHref(locale, catalogueOutlineHref(programme.slug.current)),
    action: copy.open,
    status: isProgrammeWaitlist(programme.slug.current)
      ? localizeProgrammeWaitlistLabel(locale)
      : text.available,
    programme,
  }));
  const outlines = getCatalogueOutlines({ query: '' }, programmes).map(
    (entry) => ({
      slug: entry.slug,
      title: entry.title[locale],
      summary: entry.summary[locale],
      school: 'psychology' as const,
      href: localizeHref(locale, catalogueOutlineHref(entry.slug)),
      action: localizeProgrammeViewAction(locale),
      status: text.outline,
      variants: getOutlineVariants(entry.slug, locale),
      audience: getOutlineAudience(entry.slug, locale),
    }),
  );
  const training = getPaidTrainingRows(
    events,
    { query: '' },
    new Date(),
    programmes,
  ).map(({ event, school }) => ({
    slug: event.id,
    title: event.title[locale],
    summary: event.audience?.[locale],
    school,
    href: event.pageHref
      ? localizeHref(locale, event.pageHref)
      : (eventRegistrationHref(locale, event) ??
        localizeHref(locale, '/events')),
    action:
      event.status === 'waitlist'
        ? eventsCopy[locale].joinWaitlist
        : eventsCopy[locale].details,
    status:
      event.status === 'waitlist'
        ? eventsCopy[locale].waitlist
        : event.date
          ? text.training
          : eventsCopy[locale].dateTbc,
    event,
  }));
  const groups = [
    { label: text.available, entries: published },
    { label: text.outlines, entries: outlines },
    { label: text.training, entries: training },
  ].filter(({ entries }) => entries.length > 0);
  const entries = new Map(
    groups.flatMap(({ entries }) =>
      entries.map((entry) => [entry.slug, entry] as const),
    ),
  );
  const rawSelection = Array.isArray(params.programme)
    ? params.programme.slice(0, 40)
    : [params.programme];
  const selected = [
    ...new Set(
      rawSelection.map((slug) =>
        slug ? canonicalReviewedProgrammeSlug(slug) : slug,
      ),
    ),
  ]
    .flatMap((slug) => {
      const entry =
        slug && isPublicProgrammeSlug(slug) ? entries.get(slug) : undefined;
      return entry ? [entry] : [];
    })
    .slice(0, comparisonLimit);
  const numberFormat = new Intl.NumberFormat(locale);
  const languages = new Intl.DisplayNames(locale, { type: 'language' });
  const columns = selected.map((entry) => {
    const row = 'programme' in entry ? entry.programme : null;
    const waitlist = row && isProgrammeWaitlist(entry.slug);
    const cohortDate = publishedCohortDate(row?.confirmedStartDate);
    return {
      ...entry,
      values: [
        schools[entry.school].name,
        entry.status,
        row?.languages.map((language) => languages.of(language)).join(' · '),
        row && !waitlist
          ? localizeProgrammeDelivery(locale, row.delivery)
          : 'variants' in entry
            ? entry.variants.map(({ label }) => label).join(' · ')
            : 'event' in entry
              ? localizeProgrammeDelivery(locale, trainingFormat(entry.event))
              : null,
        row?.durationHours && !waitlist
          ? teachingHours(locale, row.durationHours)
          : 'variants' in entry
            ? entry.variants
                .flatMap(({ label, duration }) =>
                  duration ? [`${label} · ${duration}`] : [],
                )
                .join(' / ')
            : null,
        row && !waitlist && cohortDate
          ? catalogueDate(locale, cohortDate)
          : 'event' in entry && entry.event.date
            ? catalogueDate(locale, entry.event.date)
            : null,
        row
          ? localizeProgrammeDetailContent(locale, {
              ...row,
              audience: row.audience ?? [],
              bodyText: '',
              outcomes: [],
            }).audience.join(' · ')
          : 'event' in entry
            ? entry.event.audience?.[locale]
            : 'audience' in entry
              ? entry.audience
              : null,
      ],
    };
  });
  const labels = [
    copy.school,
    text.status,
    copy.language,
    copy.format,
    copy.duration,
    catalogueFactsCopy[locale].cohort,
    copy.audience,
  ];
  const photo = academyArchive.classroom;
  const selectedSlugs = new Set(selected.map(({ slug }) => slug));
  const maximumSelected = selected.length === comparisonLimit;
  const arrow = locale === 'ar' ? '←' : '→';
  return (
    <>
      <SiteHeader locationPathname="/programmes/compare" />
      <main
        data-edition="programmes-compare"
        id="main-content"
        tabIndex={-1}
        className={styles.main}
      >
        <section className={styles.hero} aria-labelledby="compare-title">
          <div className={styles.heroCopy}>
            <Link href={catalogue} className={styles.catalogueLink}>
              <span aria-hidden="true">{locale === 'ar' ? '→' : '←'}</span>{' '}
              {text.browse}
            </Link>
            <span data-kicker>Luminol Academy</span>
            <h1 id="compare-title">{copy.compare}</h1>

            <p>{text.intro}</p>
          </div>
          <figure className={styles.photo}>
            <Image
              src={photo.src}
              alt={photo.alt[locale]}
              fill
              preload
              sizes="(max-width: 720px) calc(100vw - 2rem), (max-width: 1300px) 42vw, 36rem"
              data-media-source={photo.credit?.source}
              data-media-license={photo.credit?.license}
              data-media-crop={photo.credit?.crop}
            />
            <figcaption>{academyArchiveLabel[locale]}</figcaption>
          </figure>
        </section>

        {selected.length === 0 && (
          <ShortlistTray entries={[...entries.values()]} locale={locale} />
        )}
        <section className={styles.picker} aria-labelledby="picker-title">
          <div className={styles.pickerHeading}>
            <h2 id="picker-title">{text.picker}</h2>
            <span className={styles.selectionCount} data-comparison-count>
              {numberFormat.format(selected.length)} /{' '}
              {numberFormat.format(comparisonLimit)} · {text.selected}
            </span>
          </div>
          {programmes === null && (
            <p className={styles.notice}>{text.unavailable}</p>
          )}
          <form action={route + '#comparison-results'} className={styles.form}>
            {[0, 1, 2].map((index) => (
              <label key={index}>
                <span>
                  {copy.selection} {numberFormat.format(index + 1)}
                </span>
                <select
                  name="programme"
                  defaultValue={selected[index]?.slug ?? ''}
                >
                  <option value="">{copy.choose}</option>
                  {groups.map(({ label, entries }) => (
                    <optgroup key={label} label={label}>
                      {entries.map((entry) => (
                        <option key={entry.slug} value={entry.slug}>
                          {entry.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            ))}
            <div className={styles.actions}>
              <button type="submit">
                {text.update} <span aria-hidden="true">{arrow}</span>
              </button>
              {selected.length > 0 && <Link href={route}>{text.clear}</Link>}
            </div>
          </form>
          {selected.length === 0 && (
            <p className={styles.hint}>{text.emptyHint}</p>
          )}
        </section>

        {columns.length > 0 && (
          <section
            id="comparison-results"
            className={styles.results}
            aria-labelledby="comparison-results-title"
          >
            <h2 id="comparison-results-title">{text.results}</h2>
            <div className={styles.tools}>
              {columns.length > 1 && (
                <label>
                  <input type="checkbox" />
                  {
                    {
                      en: 'Show differences only',
                      fr: 'Afficher uniquement les différences',
                      ar: 'عرض الاختلافات فقط',
                    }[locale]
                  }
                </label>
              )}
              <a href={localizeHref(locale, '/contact#contact-form')}>
                {
                  {
                    en: 'Ask the team about fees',
                    fr: 'Demander les tarifs à l’équipe',
                    ar: 'استفسر عن الرسوم من الفريق',
                  }[locale]
                }
              </a>
            </div>
            {columns.length > 1 && (
              <div className={styles.jump}>
                {columns.map((column) => (
                  <a href={'#compare-' + column.slug} key={column.slug}>
                    {column.title}
                  </a>
                ))}
              </div>
            )}
            <div className={styles.cards} data-count={columns.length}>
              {columns.map((column, columnIndex) => (
                <article
                  data-school-tone={column.school}
                  key={column.slug}
                  id={'compare-' + column.slug}
                  data-comparison-programme={column.slug}
                >
                  <div className={styles.cardIntro}>
                    <span className={styles.label}>
                      {numberFormat.format(columnIndex + 1)} ·{' '}
                      {schools[column.school].name}
                    </span>
                    <h3 dir="auto">{column.title}</h3>
                    {column.summary && <p dir="auto">{column.summary}</p>}
                  </div>
                  <dl aria-label={text.fields}>
                    {labels.map((label, index) => (
                      <div
                        key={label}
                        data-difference={
                          (columns.length > 1 &&
                            new Set(
                              columns.map((item) => item.values[index] || null),
                            ).size > 1) ||
                          undefined
                        }
                      >
                        <dt>{label}</dt>
                        <dd dir="auto">
                          {column.values[index] || <span>{text.missing}</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <Link href={column.href}>
                    {column.action} <span aria-hidden="true">{arrow}</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
        <section
          className={styles.library}
          aria-labelledby="comparison-library"
        >
          <h2 id="comparison-library">{text.library}</h2>
          {maximumSelected && <p>{text.limit}</p>}
          {groups.map(({ label, entries }) => (
            <div key={label} className={styles.libraryGroup}>
              <h3>{label}</h3>
              <ul>
                {entries.map((entry) => {
                  const picked = selectedSlugs.has(entry.slug);
                  return (
                    <li key={entry.slug}>
                      {picked ? (
                        <Link
                          className={styles.libraryItem}
                          href={comparisonHref(
                            locale,
                            [...selectedSlugs].filter(
                              (slug) => slug !== entry.slug,
                            ),
                          )}
                          prefetch={false}
                        >
                          <bdi>{entry.title}</bdi>
                          <small>
                            {
                              { en: 'Remove', fr: 'Retirer', ar: 'إزالة' }[
                                locale
                              ]
                            }
                          </small>
                        </Link>
                      ) : maximumSelected ? (
                        <span
                          className={styles.libraryItem}
                          aria-disabled="true"
                        >
                          <bdi>{entry.title}</bdi>
                        </span>
                      ) : (
                        <Link
                          className={styles.libraryItem}
                          href={comparisonHref(locale, [
                            ...selectedSlugs,
                            entry.slug,
                          ])}
                          aria-label={`${text.add} · ${entry.title}`}
                          prefetch={false}
                        >
                          <bdi>{entry.title}</bdi>
                          <span aria-hidden="true">+</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
