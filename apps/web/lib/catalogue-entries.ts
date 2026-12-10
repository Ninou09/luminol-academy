import { hasEventEnded } from './events';
import {
  editorialPhotos,
  newEditorialPhotos,
  type PeoplePhoto,
} from './people-photos';
import {
  foldProgrammeSearch,
  type ProgrammeDiscoveryFilters,
} from './programme-discovery';
import {
  clinicalPathways,
  familyPathways,
  founderProgrammeSource,
} from './psychology-library';
import { isEventScheduled, type PublishedEvent } from './public-events';
import { getSchools, type SchoolSlug } from './schools';

export function catalogueOutlineHref(slug: string) {
  return new URL('/' + slug, founderProgrammeSource).href;
}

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
