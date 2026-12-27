import { ReadingShelf } from '../../components/reading-shelf';
import { HistoryPreference } from '../../components/reading-history';
import { StudyLink } from '../../components/study-link';
import { FilterToggle } from './filter-toggle';
import { academyArchive } from '../../lib/academy-archive';
import { recordSearchTelemetry, SearchSurface } from '@luminol/database';
import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Image from 'next/image';
import Link from 'next/link';

import {
  ShortlistButton,
  ShortlistTray,
} from '../../components/programme-shortlist';
import {
  catalogueDate,
  getOutlineVariants,
  publishedCohortDate,
  teachingHours,
  trainingFormat,
} from '../../lib/catalogue-facts';
import { SiteFooter, SiteHeader } from '../../components/site-shell';
import {
  buildProgrammeContactHref,
  buildSchoolContactHref,
} from '../../lib/programme-contact';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammePublicCopy,
  localizeProgrammeViewAction,
  localizeProgrammeWaitlistLabel,
  normalizeProgrammeDelivery,
  programmeDeliveryModes,
} from '../../lib/programme-presentation';
import {
  filterPublicProgrammes,
  hasProgrammeDiscoveryFilters,
  parseProgrammeDiscoveryParams,
} from '../../lib/programme-discovery';
import { getPublicCopy } from '../../lib/public-localization';
import { reviewedProgrammePath } from '../../lib/reviewed-programme-outlines';
import { NativeWaitlistDialog } from '../../components/native-waitlist-dialog';
import { nativeProgrammeInterestEnabled } from '../../lib/native-waitlist.server';
import { getRequestLocale } from '../../lib/request-locale';
import {
  buildSanityProgrammeImageUrl,
  getPublicProgrammes,
} from '../../lib/sanity';
import { getSchools, type SchoolSlug } from '../../lib/schools';
import { familyPathways } from '../../lib/psychology-library';
import { getProgrammeCatalogueCover } from '../../lib/programme-catalogue-covers';
import {
  getProgrammeCover,
  programmeCoverCredit,
} from '../../lib/programme-covers';
import {
  buildProgrammeListJsonLd,
  serializeJsonLd,
} from '../../lib/structured-data';
import styles from './page.module.css';
import { discoverCopy } from '../../lib/discover-copy';
import { CatalogueEvents } from './catalogue-events';
import { getPublicEvents } from '../../lib/public-events';
import { CatalogueOutline, CataloguePaidTraining } from './catalogue-outlines';
import {
  getCatalogueOutlines,
  getPaidTrainingRows,
} from '../../lib/catalogue-entries';
import {
  homeSchoolPhotos,
  illustrativePhotoCredit,
} from '../../lib/people-photos';

type ProgrammesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: ProgrammesPageProps): Promise<Metadata> {
  const [locale, rawFilters] = await Promise.all([
    getRequestLocale(),
    searchParams,
  ]);
  const filters = parseProgrammeDiscoveryParams(rawFilters);
  return buildPublicMetadata(
    locale,
    '/programmes',
    publicSearch['/programmes'][locale],
    {
      noindex: hasProgrammeDiscoveryFilters(filters),
    },
  );
}

const schoolCodes = {
  psychology: 'PSYCHOLOGY',
  languages: 'LANGUAGES',
  training: 'TRAINING',
} as const;

const familySlugs = new Set([
  ...familyPathways.map(({ slug }) => slug),
  'learning-difficulties-course',
  'child-psychology-diagnosis-intervention',
]);

const catalogueGroups = {
  psychology: {
    en: 'Therapy and counselling',
    fr: 'Thérapies et accompagnement',
    ar: 'العلاج والإرشاد النفسي',
  },
  family: {
    en: 'Child development and families',
    fr: 'Développement de l’enfant et familles',
    ar: 'نمو الطفل والأسرة',
  },
  languages: {
    en: 'Languages',
    fr: 'Langues',
    ar: 'اللغات',
  },
  training: {
    en: 'Professional Training',
    fr: 'Formation professionnelle',
    ar: 'التكوين المهني',
  },
} as const;

function catalogueGroup(
  school: SchoolSlug,
  slug: string,
): keyof typeof catalogueGroups {
  return school === 'psychology' && familySlugs.has(slug) ? 'family' : school;
}

export default async function ProgrammesPage({
  searchParams,
}: ProgrammesPageProps) {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).programmes;
  const schools = getSchools(locale);
  const viewProgrammeLabel = localizeProgrammeViewAction(locale);
  const filters = parseProgrammeDiscoveryParams(await searchParams);
  const [sourceProgrammes, events] = await Promise.all([
    getPublicProgrammes(),
    getPublicEvents(),
  ]);
  const now = new Date();
  const paidTraining = getPaidTrainingRows(
    events,
    filters,
    now,
    sourceProgrammes,
  );
  const fullOutlines = getCatalogueOutlines({ query: '' }, sourceProgrammes);
  const fullTraining = getPaidTrainingRows(
    events,
    { query: '' },
    now,
    sourceProgrammes,
  );
  const availableForComparison = [
    ...(sourceProgrammes ?? []).map((programme) => ({
      slug: programme.slug.current,
      title: localizeProgrammePublicCopy(locale, programme).title,
    })),
    ...fullOutlines.map(({ slug, title }) => ({ slug, title: title[locale] })),
    ...fullTraining.map(({ event }) => ({
      slug: event.id,
      title: event.title[locale],
    })),
  ];
  const formats = programmeDeliveryModes.filter(
    (mode) =>
      filters.format === mode ||
      sourceProgrammes?.some(
        (programme) => normalizeProgrammeDelivery(programme.delivery) === mode,
      ) ||
      fullOutlines.some(({ slug }) =>
        getOutlineVariants(slug, locale).some(
          (variant) => variant.mode === mode,
        ),
      ) ||
      fullTraining.some(({ event }) => trainingFormat(event) === mode),
  );
  const formatLabels = {
    en: ['Format', 'All formats'],
    fr: ['Modalité', 'Toutes les modalités'],
    ar: ['صيغة التكوين', 'جميع الصيغ'],
  }[locale];
  const programmes = sourceProgrammes
    ? filterPublicProgrammes(sourceProgrammes, filters)
    : null;
  const outlines = getCatalogueOutlines(filters, sourceProgrammes);
  function countForSchool(
    school: (typeof schools)[keyof typeof schools]['slug'],
  ) {
    const next = { ...filters, school };
    const count =
      filterPublicProgrammes(sourceProgrammes ?? [], next).length +
      getCatalogueOutlines(next, sourceProgrammes).length +
      getPaidTrainingRows(events, next, now, sourceProgrammes).length;
    return new Intl.NumberFormat(locale).format(count);
  }
  const resultCount =
    (programmes?.length ?? 0) + outlines.length + paidTraining.length;
  const publishedRows = programmes
    ? [
        ...programmes.filter(
          ({ slug }) => slug.current === 'acceptance-commitment-therapy-act',
        ),
        ...programmes.filter(
          ({ slug }) => slug.current !== 'acceptance-commitment-therapy-act',
        ),
      ]
    : [];
  const isUnfilteredCatalogue = !hasProgrammeDiscoveryFilters(filters);
  const featuredProgramme =
    isUnfilteredCatalogue && publishedRows.length <= 4
      ? publishedRows[0]
      : undefined;
  const catalogueList = [
    ...publishedRows.map((programme) => ({
      name: localizeProgrammePublicCopy(locale, programme).title,
      href: localizeHref(locale, reviewedProgrammePath(programme.slug.current)),
    })),
    ...outlines.map((entry) => ({
      name: entry.title[locale],
      href: localizeHref(locale, reviewedProgrammePath(entry.slug)),
    })),
  ];
  const programmeListJsonLd =
    isUnfilteredCatalogue && catalogueList.length
      ? buildProgrammeListJsonLd(catalogueList)
      : null;
  const programmeInterestEnabled = nativeProgrammeInterestEnabled();

  if (programmes !== null && filters.query.length >= 2) {
    await recordSearchTelemetry({
      surface: SearchSurface.PUBLIC_PROGRAMMES,
      resultCount,
    });
  }

  const renderPublishedCard = (programme: (typeof publishedRows)[number]) => {
    const publicCopy = localizeProgrammePublicCopy(locale, programme);
    const cohortDate = publishedCohortDate(programme.confirmedStartDate, now);
    const isWaitlist = isProgrammeWaitlist(programme.slug.current);
    const waitlistLabel = isWaitlist
      ? localizeProgrammeWaitlistLabel(locale)
      : null;
    const contactLabel = isWaitlist
      ? {
          en: 'Join the waitlist',
          fr: 'Rejoindre la liste d’attente',
          ar: 'انضم إلى قائمة الانتظار',
        }[locale]
      : {
          en: 'Request information',
          fr: 'Demander des informations',
          ar: 'اطلب معلومات',
        }[locale];
    const deliveryLabel = isWaitlist
      ? null
      : localizeProgrammeDelivery(locale, programme.delivery);
    const programmeHref = localizeHref(
      locale,
      reviewedProgrammePath(programme.slug.current),
    );
    const contactHref = buildProgrammeContactHref(
      locale,
      programme.slug.current,
    );
    const schoolName = schools[programme.school].name;
    const programmeActionLabel = `${viewProgrammeLabel}: ${publicCopy.title}`;
    const schoolActionLabel = `${copy.viewSchool}: ${schoolName}`;
    const titleId = `programme-card-${programme.slug.current}-title`;

    const catalogueCover = getProgrammeCatalogueCover(programme.slug.current);
    const dedicatedCover =
      catalogueCover ?? getProgrammeCover(programme.slug.current);
    const cover =
      dedicatedCover ??
      (programme.school === 'psychology'
        ? academyArchive.classroom
        : homeSchoolPhotos[programme.school]);
    const credit =
      cover.credit ??
      (dedicatedCover ? programmeCoverCredit : illustrativePhotoCredit);
    return (
      <article
        data-reveal
        className={styles.card}
        key={programme._id}
        aria-labelledby={titleId}
        data-programme-card
        data-catalogue-theme={catalogueCover?.theme}
        data-catalogue-feature={
          featuredProgramme?._id === programme._id || undefined
        }
      >
        {programme.image && !catalogueCover ? (
          <Image
            className={styles.image}
            src={buildSanityProgrammeImageUrl(programme.image)}
            alt={programme.image.alt}
            width={1200}
            height={675}
            sizes={
              featuredProgramme?._id === programme._id
                ? '(max-width: 760px) 92vw, 530px'
                : '(max-width: 580px) 92vw, (max-width: 920px) 45vw, 370px'
            }
          />
        ) : (
          <Image
            className={styles.image}
            src={cover.src}
            alt={cover.alt[locale]}
            quality={catalogueCover ? 90 : 75}
            width={cover.width}
            height={cover.height}
            sizes={
              featuredProgramme?._id === programme._id
                ? '(max-width: 760px) 92vw, 530px'
                : '(max-width: 580px) 92vw, (max-width: 920px) 45vw, 370px'
            }
            data-media-source={credit.source}
            data-media-license={credit.license}
            data-media-crop={cover.credit?.crop ?? 'center-center'}
          />
        )}

        <div className={styles.cardBody}>
          <div className={styles.meta}>
            <span>{schoolName}</span>
            {programme.featured ? <span>{copy.featured}</span> : null}
            <span data-enrolment={isWaitlist ? 'waitlist' : 'enquire'}>
              {waitlistLabel ??
                {
                  en: 'Enquire about availability',
                  fr: 'Disponibilité sur demande',
                  ar: 'استفسر عن توفر المقاعد',
                }[locale]}
            </span>
          </div>
          <h3 id={titleId} dir="auto">
            <Link
              className={styles.titleLink}
              href={programmeHref}
              data-public-action="Programme opened"
            >
              {publicCopy.title}
            </Link>
          </h3>
          {!isWaitlist ? (
            <ul className={styles.tags} aria-label={copy.detailsAria}>
              {programme.languages.map((language) => (
                <li key={language}>{copy.languageNames[language]}</li>
              ))}
              {deliveryLabel ? <li>{deliveryLabel}</li> : null}
              {cohortDate ? (
                <li>
                  <time dateTime={cohortDate}>
                    {catalogueDate(locale, cohortDate)}
                  </time>
                </li>
              ) : null}
              {programme.durationHours ? (
                <li>{teachingHours(locale, programme.durationHours)}</li>
              ) : null}
            </ul>
          ) : null}
          <p dir="auto">
            {isWaitlist
              ? {
                  ar: 'لأخصائيي علم النفس والمهتمين بالعلاج بالتقبل والالتزام.',
                  fr: 'Pour les professionnels de la psychologie et les personnes qui souhaitent découvrir l’ACT.',
                  en: 'For psychology professionals and people interested in learning ACT.',
                }[locale]
              : publicCopy.summary}
          </p>
          <div className={styles.cardActions} data-programme-actions>
            <Link
              className={styles.primaryAction}
              href={programmeHref}
              aria-label={programmeActionLabel}
              data-editorial-primary
              data-public-action="Programme opened"
              data-programme-primary-action
            >
              {viewProgrammeLabel}
            </Link>
            <NativeWaitlistDialog
              locale={locale}
              copy={getPublicCopy(locale).form}
              className={styles.secondaryAction}
              label={contactLabel}
              title={publicCopy.title}
              href={`${contactHref}&intake=programme#contact-form`}
              preview={!programmeInterestEnabled}
              programme={{
                slug: programme.slug.current,
                school: schoolCodes[programme.school],
              }}
              intent={isWaitlist ? 'waitlist' : 'interest'}
            />
            <Link
              className={styles.tertiaryAction}
              href={localizeHref(
                locale,
                `/schools/${programme.school}#programs`,
              )}
              aria-label={schoolActionLabel}
            >
              {copy.viewSchool}
            </Link>
            <ShortlistButton
              slug={programme.slug.current}
              title={publicCopy.title}
              locale={locale}
            />
          </div>
        </div>
      </article>
    );
  };

  const results =
    resultCount > 0 ? (
      <section aria-labelledby="programme-results-title">
        <div className={styles.resultHeading} aria-live="polite">
          <h2 id="programme-results-title">
            {new Intl.NumberFormat(locale).format(resultCount)}{' '}
            {resultCount === 1 ? copy.programmeSingular : copy.programmePlural}
          </h2>
        </div>

        {(Object.keys(catalogueGroups) as (keyof typeof catalogueGroups)[]).map(
          (group) => {
            const published = publishedRows.filter(
              ({ school, slug }) =>
                catalogueGroup(school, slug.current) === group,
            );
            const paid = paidTraining.filter(
              ({ school, event }) => catalogueGroup(school, event.id) === group,
            );
            const reference = outlines.filter(
              ({ slug }) => catalogueGroup('psychology', slug) === group,
            );
            if (!published.length && !paid.length && !reference.length)
              return null;
            const titleId = `programme-group-${group}`;
            return (
              <div
                key={group}
                className={styles.group}
                role="group"
                aria-labelledby={titleId}
                data-programme-group={group}
              >
                <p className={styles.groupTitle} id={titleId}>
                  {catalogueGroups[group][locale]}
                </p>
                <div className={styles.grid}>
                  {published.map(renderPublishedCard)}
                  {paid.map((row) => (
                    <CataloguePaidTraining
                      key={row.event.id}
                      row={row}
                      locale={locale}
                    />
                  ))}
                  {reference.map((entry) => (
                    <CatalogueOutline
                      key={entry.slug}
                      entry={entry}
                      locale={locale}
                    />
                  ))}
                </div>
              </div>
            );
          },
        )}
      </section>
    ) : null;

  return (
    <>
      {programmeListJsonLd ? (
        <script
          type="application/ld+json"
          data-programme-list-jsonld
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(programmeListJsonLd),
          }}
        />
      ) : null}
      <SiteHeader locationPathname="/programmes" />
      <main
        data-edition="programmes"
        id="main-content"
        tabIndex={-1}
        data-editorial-surface
      >
        <section
          className={styles.hero}
          aria-labelledby="programmes-hero-title"
        >
          <div className={styles.heroCopy}>
            <p data-kicker>Luminol Academy</p>
            <h1 id="programmes-hero-title" data-editorial-heading="hero">
              {
                {
                  en: 'Programme catalogue',
                  fr: 'Catalogue des programmes',
                  ar: 'دليل البرامج التدريبية',
                }[locale]
              }
            </h1>
            <p>{copy.heroBody}</p>
            <p className={styles.compare}>
              <Link href={localizeHref(locale, '/programmes/compare')}>
                {discoverCopy[locale].compare}{' '}
                <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
              </Link>
            </p>
            <form
              key={JSON.stringify(filters)}
              className={styles.filters}
              data-format-filter={formats.length > 0 || undefined}
              action={localizeHref(locale, '/programmes')}
              method="get"
              autoComplete="off"
              role="search"
              aria-label={copy.searchLabel}
            >
              <label className={styles.queryField} htmlFor="programme-query">
                <span>{copy.searchLabel}</span>
                <input
                  id="programme-query"
                  name="q"
                  type="search"
                  dir="auto"
                  defaultValue={filters.query}
                  maxLength={100}
                  placeholder={
                    {
                      en: 'Try ACT or parenting',
                      fr: 'Ex. ACT ou parentalité',
                      ar: 'مثال: ACT أو التربية',
                    }[locale]
                  }
                />
              </label>

              <FilterToggle
                label={{ en: 'Filters', fr: 'Filtres', ar: 'تصفية' }[locale]}
                count={
                  [filters.school, filters.language, filters.format].filter(
                    Boolean,
                  ).length
                }
              />
              <label htmlFor="programme-school">
                <span>{copy.schoolLabel}</span>
                <select
                  id="programme-school"
                  name="school"
                  defaultValue={filters.school ?? ''}
                >
                  <option value="">{copy.allSchools}</option>
                  {Object.values(schools).map((school) => (
                    <option key={school.slug} value={school.slug}>
                      {school.name} ({countForSchool(school.slug)})
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="programme-language">
                <span>{copy.languageLabel}</span>
                <select
                  id="programme-language"
                  name="language"
                  defaultValue={filters.language ?? ''}
                >
                  <option value="">{copy.allLanguages}</option>
                  {Object.entries(copy.languageNames).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              {formats.length > 0 && (
                <label htmlFor="programme-format">
                  <span>{formatLabels[0]}</span>
                  <select
                    id="programme-format"
                    name="format"
                    defaultValue={filters.format ?? ''}
                  >
                    <option value="">{formatLabels[1]}</option>
                    {formats.map((mode) => (
                      <option key={mode} value={mode}>
                        {localizeProgrammeDelivery(locale, mode)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className={styles.filterActions}>
                <button type="submit">{copy.apply}</button>
                <Link href={localizeHref(locale, '/programmes')}>
                  {copy.clear}
                </Link>
              </div>
            </form>
            {(filters.language || filters.format) && (
              <p className={styles.filterHint}>
                {
                  {
                    en: 'Formats include published course outlines. Language filters use confirmed teaching languages.',
                    fr: 'Les modalités incluent les plans de formation publiés. Le filtre de langue utilise les langues d’enseignement confirmées.',
                    ar: 'تشمل الصيغ محاور البرامج المنشورة. ويعتمد فلتر اللغة على لغات التدريس المؤكدة.',
                  }[locale]
                }
              </p>
            )}
          </div>
        </section>

        <section className={styles.catalogueResults}>
          <ReadingShelf locale={locale} programmes={sourceProgrammes} />
          <ShortlistTray entries={availableForComparison} locale={locale} />
          {resultCount > 0 ? (
            results
          ) : programmes === null ? (
            <div
              className={`${styles.emptyState} ${styles.unavailable}`}
              role="status"
            >
              <span className={styles.emptyOrb} aria-hidden="true" />
              <h2>{copy.unavailableTitle}</h2>
              <p>{copy.unavailableBody}</p>
              <div className={styles.emptyActions}>
                <Link href={localizeHref(locale, '/schools')}>
                  {copy.exploreSchools}
                </Link>
                <Link href={buildSchoolContactHref(locale, filters.school)}>
                  {copy.askLuminol}{' '}
                  <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className={styles.emptyState} aria-live="polite">
              <h2>{copy.emptyTitle}</h2>
              <p>{copy.emptyBody}</p>
              <Link href={localizeHref(locale, '/programmes')}>
                {copy.reset}
              </Link>
            </div>
          )}
        </section>
        {filters.school === 'languages' && (
          <StudyLink locale={locale} language />
        )}
        <StudyLink locale={locale} />
        {isUnfilteredCatalogue && (
          <CatalogueEvents
            locale={locale}
            events={events}
            exclude={paidTraining.map(({ event }) => event.id)}
            now={now}
          />
        )}
        <HistoryPreference locale={locale} />
      </main>
      <SiteFooter />
    </>
  );
}
