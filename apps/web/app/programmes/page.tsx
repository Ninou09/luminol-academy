import { recordSearchTelemetry, SearchSurface } from '@luminol/database';
import { localizeHref } from '@luminol/localization';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';
import Form from 'next/form';
import Image from 'next/image';
import Link from 'next/link';

import { SiteFooter, SiteHeader } from '../../components/site-shell';
import { buildProgrammeContactHref } from '../../lib/programme-contact';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammeEnquiryAction,
  localizeProgrammePublicCopy,
  localizeProgrammeViewAction,
  localizeProgrammeWaitlistAction,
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
import { getRequestLocale } from '../../lib/request-locale';
import {
  buildSanityProgrammeImageUrl,
  getPublicProgrammes,
} from '../../lib/sanity';
import { schoolPhotos } from '../../lib/school-photos';
import { getSchools } from '../../lib/schools';
import {
  buildProgrammeListJsonLd,
  serializeJsonLd,
} from '../../lib/structured-data';
import styles from './page.module.css';
import { CatalogueEvents } from './catalogue-events';
import { getPublicEvents } from '../../lib/public-events';
import {
  CatalogueOutline,
  CataloguePaidTraining,
  getCatalogueOutlines,
  getPaidTrainingRows,
} from './catalogue-outlines';
import {
  editorialPhotos,
  illustrativePhotoCredit,
  peoplePhotos,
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

export default async function ProgrammesPage({
  searchParams,
}: ProgrammesPageProps) {
  const locale = await getRequestLocale();
  const copy = getPublicCopy(locale).programmes;
  const schools = getSchools(locale);
  const viewProgrammeLabel = localizeProgrammeViewAction(locale);
  const enquiryProgrammeLabel = localizeProgrammeEnquiryAction(locale);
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
  const formats = programmeDeliveryModes.filter(
    (mode) =>
      filters.format === mode ||
      sourceProgrammes?.some(
        (programme) => normalizeProgrammeDelivery(programme.delivery) === mode,
      ),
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
  const programmeListJsonLd =
    programmes !== null && programmes.length > 0 && isUnfilteredCatalogue
      ? buildProgrammeListJsonLd(
          programmes.map((programme) => ({
            name: localizeProgrammePublicCopy(locale, programme).title,
            href: localizeHref(locale, `/programmes/${programme.slug.current}`),
          })),
        )
      : null;

  if (programmes !== null && filters.query.length >= 2) {
    await recordSearchTelemetry({
      surface: SearchSurface.PUBLIC_PROGRAMMES,
      resultCount,
    });
  }

  const results =
    resultCount > 0 ? (
      <section aria-labelledby="programme-results-title">
        <div className={styles.resultHeading} aria-live="polite">
          <h2 id="programme-results-title">
            {new Intl.NumberFormat(locale).format(resultCount)}{' '}
            {resultCount === 1 ? copy.programmeSingular : copy.programmePlural}
          </h2>
        </div>

        <div className={styles.grid}>
          {publishedRows.map((programme, index) => {
            const publicCopy = localizeProgrammePublicCopy(locale, programme);
            const isWaitlist = isProgrammeWaitlist(programme.slug.current);
            const waitlistLabel = isWaitlist
              ? localizeProgrammeWaitlistLabel(locale)
              : null;
            const contactLabel = isWaitlist
              ? localizeProgrammeWaitlistAction(locale)
              : enquiryProgrammeLabel;
            const deliveryLabel = isWaitlist
              ? null
              : localizeProgrammeDelivery(locale, programme.delivery);
            const programmeHref = localizeHref(
              locale,
              `/programmes/${programme.slug.current}`,
            );
            const contactHref = buildProgrammeContactHref(
              locale,
              programme.slug.current,
            );
            const schoolName = schools[programme.school].name;
            const programmeActionLabel = `${viewProgrammeLabel}: ${publicCopy.title}`;
            const schoolActionLabel = `${copy.viewSchool}: ${schoolName}`;
            const contactActionLabel = `${contactLabel}: ${publicCopy.title}`;
            const titleId = `programme-card-${index + 1}-title`;

            const cover =
              programme.slug.current === 'acceptance-commitment-therapy-act'
                ? schoolPhotos['psychology-act-workshop']
                : {
                    psychology: peoplePhotos.academySupervision,
                    languages: editorialPhotos.languageClass,
                    training: editorialPhotos.teamWorkshop,
                  }[programme.school];
            return (
              <article
                className={styles.card}
                key={programme._id}
                aria-labelledby={titleId}
                data-programme-card
              >
                {!isWaitlist && programme.image ? (
                  <Image
                    className={styles.image}
                    src={buildSanityProgrammeImageUrl(programme.image)}
                    alt={programme.image.alt}
                    width={1200}
                    height={675}
                    sizes="(max-width: 760px) 95vw, (max-width: 1280px) 44vw, 520px"
                  />
                ) : cover ? (
                  <Image
                    className={styles.image}
                    src={cover.src}
                    alt={cover.alt[locale]}
                    width={cover.width}
                    height={cover.height}
                    sizes="(max-width: 760px) 95vw, (max-width: 1280px) 44vw, 520px"
                    data-media-source={illustrativePhotoCredit.source}
                    data-media-license={illustrativePhotoCredit.license}
                  />
                ) : null}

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
                  <p dir="auto">
                    {isWaitlist
                      ? {
                          ar: 'لأخصائيي علم النفس والمهتمين بالعلاج بالتقبل والالتزام.',
                          fr: 'Pour les professionnels de la psychologie et les personnes qui souhaitent découvrir l’ACT.',
                          en: 'For psychology professionals and people interested in learning ACT.',
                        }[locale]
                      : publicCopy.summary}
                  </p>
                  {!isWaitlist ? (
                    <ul className={styles.tags} aria-label={copy.detailsAria}>
                      {programme.languages.map((language) => (
                        <li key={language}>{copy.languageNames[language]}</li>
                      ))}
                      {deliveryLabel ? <li>{deliveryLabel}</li> : null}
                    </ul>
                  ) : null}
                  <div className={styles.cardActions} data-programme-actions>
                    <Link
                      className={styles.primaryAction}
                      href={programmeHref}
                      aria-label={programmeActionLabel}
                      data-public-action="Programme opened"
                      data-programme-primary-action
                    >
                      {viewProgrammeLabel}
                    </Link>
                    <Link
                      className={styles.secondaryAction}
                      href={contactHref}
                      aria-label={contactActionLabel}
                      data-programme-enquiry-action
                    >
                      {contactLabel}
                    </Link>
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
                  </div>
                </div>
              </article>
            );
          })}
          {paidTraining.map((row) => (
            <CataloguePaidTraining
              key={row.event.id}
              row={row}
              locale={locale}
            />
          ))}
          {outlines.map((entry) => (
            <CatalogueOutline key={entry.slug} entry={entry} locale={locale} />
          ))}
        </div>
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
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section
          className={styles.hero}
          aria-labelledby="programmes-hero-title"
        >
          <div className={styles.heroCopy}>
            <h1 id="programmes-hero-title">
              {
                {
                  en: 'Programme catalogue',
                  fr: 'Catalogue des programmes',
                  ar: 'دليل البرامج التدريبية',
                }[locale]
              }
            </h1>
            <p>{copy.heroBody}</p>
            <Form
              key={JSON.stringify(filters)}
              className={styles.filters}
              data-format-filter={formats.length > 0 || undefined}
              action={localizeHref(locale, '/programmes')}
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
                  placeholder={copy.searchPlaceholder}
                />
              </label>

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
                      {school.name}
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
            </Form>
          </div>
        </section>

        <section className={styles.catalogueResults}>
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
                <Link href={localizeHref(locale, '/contact')}>
                  {copy.askLuminol} <span aria-hidden="true">→</span>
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
        {isUnfilteredCatalogue && (
          <CatalogueEvents
            locale={locale}
            events={events}
            exclude={paidTraining.map(({ event }) => event.id)}
            now={now}
          />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
