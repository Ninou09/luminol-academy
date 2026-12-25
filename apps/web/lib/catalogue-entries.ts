import { getOutlineVariants, trainingFormat } from './catalogue-facts';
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
  canonicalReviewedProgrammeSlug,
  reviewedProgrammeOutlines,
  reviewedProgrammePath,
} from './reviewed-programme-outlines';
import { isEventScheduled, type PublishedEvent } from './public-events';
import { getSchools, type SchoolSlug } from './schools';

export function catalogueOutlineHref(slug: string) {
  return reviewedProgrammePath(slug);
}

export function getCatalogueOutlines(
  filters: ProgrammeDiscoveryFilters,
  published: readonly { slug: { current: string } }[] | null,
) {
  if ((filters.school && filters.school !== 'psychology') || filters.language)
    return [];
  const slugs = new Set(
    published?.map(({ slug }) =>
      canonicalReviewedProgrammeSlug(slug.current),
    ) ?? [],
  );
  return reviewedProgrammeOutlines.filter(
    ({ slug, title, summary, modules, sourceSlug }) =>
      !slugs.has(slug) &&
      (!filters.format ||
        getOutlineVariants(slug, 'en').some(
          ({ mode }) => mode === filters.format,
        )) &&
      matchesCatalogueText(filters.query, 'psychology', [
        slug,
        sourceSlug,
        ...Object.values(title),
        ...Object.values(summary),
        ...Object.values(modules).flat(),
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
  if (filters.language) return [];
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
      (filters.format && trainingFormat(event) !== filters.format) ||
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
