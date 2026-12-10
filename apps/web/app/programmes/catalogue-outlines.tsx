import type { Locale } from '@luminol/localization';
import { eventsCopy, hasEventEnded } from '../../lib/events';
import { isEventScheduled, type PublishedEvent } from '../../lib/public-events';
import Image from 'next/image';

import {
  editorialPhotos,
  illustrativePhotoCredit,
  newEditorialPhotos,
  peoplePhotos,
  type PeoplePhoto,
} from '../../lib/people-photos';
import {
  getProgrammeCover,
  programmeCoverCredit,
} from '../../lib/programme-covers';
import {
  clinicalPathways,
  familyPathways,
  founderProgrammeSource,
} from '../../lib/psychology-library';
import {
  foldProgrammeSearch,
  type ProgrammeDiscoveryFilters,
} from '../../lib/programme-discovery';
import { getSchools, type SchoolSlug } from '../../lib/schools';
import styles from './page.module.css';

const copy = {
  en: {
    status: 'Course outline',
    action: 'View course outline',
    language: 'Original outline in Arabic',
  },
  fr: {
    status: 'Présentation du cours',
    action: 'Voir la présentation du cours',
    language: 'Présentation originale en arabe',
  },
  ar: {
    status: 'محاور الدورة',
    action: 'اطّلع على محاور الدورة',
    language: 'المحاور الأصلية بالعربية',
  },
} as const;

export function getCatalogueOutlines(
  filters: ProgrammeDiscoveryFilters,
  published: readonly { slug: { current: string } }[] | null,
) {
  if (
    (filters.school && filters.school !== 'psychology') ||
    filters.language ||
    filters.format
  )
    return [];
  const slugs = new Set(published?.map(({ slug }) => slug.current) ?? []);
  if (slugs.has('acceptance-commitment-therapy-act')) {
    slugs.add('act-therapy-techniques-course');
  }
  return [...clinicalPathways, ...familyPathways].filter(
    ({ slug, title, summary }) =>
      !slugs.has(slug) &&
      matchesCatalogueText(filters.query, 'psychology', [
        slug,
        ...Object.values(title),
        ...Object.values(summary),
      ]),
  );
}

function matchesCatalogueText(
  query: string,
  school: SchoolSlug,
  values: readonly string[],
) {
  const schoolNames = (['en', 'fr', 'ar'] as const).map(
    (locale) => getSchools(locale)[school].name,
  );
  const text = foldProgrammeSearch([...values, ...schoolNames].join(' '));
  return foldProgrammeSearch(query)
    .split(' ')
    .every((word) => text.includes(word));
}

const paidTrainingCovers = {
  'self-hypnosis': {
    school: 'psychology',
    image: newEditorialPhotos.quietRoom,
  },
  'short-term-therapies': {
    school: 'training',
    image: editorialPhotos.teamWorkshop,
  },
} as const satisfies Record<string, { school: SchoolSlug; image: PeoplePhoto }>;

export function getPaidTrainingRows(
  events: readonly PublishedEvent[],
  filters: ProgrammeDiscoveryFilters,
  now: Date,
  published: readonly { slug: { current: string } }[] | null,
) {
  if (filters.language || filters.format) return [];
  const slugs = new Set(published?.map(({ slug }) => slug.current));
  return events.flatMap((event) => {
    const cover = Object.hasOwn(paidTrainingCovers, event.id)
      ? paidTrainingCovers[event.id as keyof typeof paidTrainingCovers]
      : undefined;

    if (
      !cover ||
      slugs.has(event.id) ||
      event.free !== false ||
      !isEventScheduled(event) ||
      hasEventEnded(event, now) ||
      (filters.school && filters.school !== cover.school) ||
      !matchesCatalogueText(filters.query, cover.school, [
        event.id,
        ...Object.values(event.title),
        ...Object.values(event.audience ?? {}),
      ])
    )
      return [];
    return [{ event, ...cover }];
  });
}

function ReferenceCard({
  id,
  locale,
  school,
  title,
  summary,
  status,
  detail,
  fallbackImage,
  action,
  outline = false,
}: {
  id: string;
  locale: Locale;
  school: SchoolSlug;
  title: string;
  summary?: string | undefined;
  status: string;
  detail: string;
  fallbackImage: PeoplePhoto;
  action?: { href: string; label: string } | undefined;
  outline?: boolean;
}) {
  const cover = getProgrammeCover(
    id === 'act-therapy-techniques-course'
      ? 'acceptance-commitment-therapy-act'
      : id,
  );
  const image = cover ?? fallbackImage;
  const credit = cover ? programmeCoverCredit : illustrativePhotoCredit;
  const titleId = `catalogue-reference-${id}`;
  return (
    <article
      className={styles.card}
      aria-labelledby={titleId}
      data-programme-outline-card={outline || undefined}
      data-paid-training-card={!outline || undefined}
    >
      <Image
        className={styles.image}
        src={image.src}
        alt={image.alt[locale]}
        width={image.width}
        height={image.height}
        sizes="(max-width: 580px) 92vw, (max-width: 920px) 45vw, 370px"
        data-media-source={credit.source}
        data-media-license={credit.license}
        data-media-crop="center-center"
      />
      <div className={styles.cardBody}>
        <div className={styles.meta}>
          <span>{getSchools(locale)[school].name}</span>
          <span data-enrolment={outline ? 'outline' : 'waitlist'}>
            {status}
          </span>
        </div>
        <h3 id={titleId} dir="auto">
          {action && outline ? (
            <a className={styles.titleLink} href={action.href}>
              {title}
            </a>
          ) : (
            title
          )}
        </h3>
        {summary && <p dir="auto">{summary}</p>}
        <ul className={styles.tags}>
          <li>{detail}</li>
        </ul>
        {action && (
          <div className={styles.cardActions}>
            <a
              className={styles.primaryAction}
              href={action.href}
              aria-label={`${action.label} · ${title}`}
              data-editorial-primary
            >
              {action.label} <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
export function CatalogueOutline({
  entry,
  locale,
}: {
  entry: ReturnType<typeof getCatalogueOutlines>[number];
  locale: Locale;
}) {
  const text = copy[locale];
  return (
    <ReferenceCard
      id={entry.slug}
      locale={locale}
      school="psychology"
      title={entry.title[locale]}
      summary={entry.summary[locale]}
      status={text.status}
      detail={text.language}
      fallbackImage={peoplePhotos.academyLecture}
      action={{
        href: new URL('/' + entry.slug, founderProgrammeSource).href,
        label: text.action,
      }}
      outline
    />
  );
}

export function CataloguePaidTraining({
  row,
  locale,
}: {
  row: ReturnType<typeof getPaidTrainingRows>[number];
  locale: Locale;
}) {
  const { event, image, school } = row;
  const copy = eventsCopy[locale];
  const date = event.date
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeZone: 'Africa/Algiers',
      }).format(new Date(`${event.date}T12:00:00+01:00`))
    : copy.dateTbc;
  return (
    <ReferenceCard
      id={event.id}
      locale={locale}
      school={school}
      title={event.title[locale]}
      summary={event.audience?.[locale]}
      status={event.status === 'waitlist' ? copy.waitlist : date}
      detail={
        event.status === 'waitlist' && event.date
          ? `${copy.paid} · ${date}`
          : copy.paid
      }
      fallbackImage={image}
      action={
        event.registerHref
          ? {
              href: event.registerHref,
              label:
                event.status === 'waitlist' ? copy.joinWaitlist : copy.details,
            }
          : undefined
      }
    />
  );
}
