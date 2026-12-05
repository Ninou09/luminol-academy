import { matchSearchIntents } from './search-intents';
import { z } from 'zod';

import {
  localizeProgrammeDelivery,
  localizeProgrammePublicCopy,
  normalizeProgrammeDelivery,
  programmeDeliveryModes,
} from './programme-presentation';
import {
  PROGRAMME_LANGUAGE_CODES,
  type CmsProgrammeLanguage,
  type PublicCmsProgramme,
} from './sanity';
import { getSchools, isSchoolSlug, type SchoolSlug } from './schools';

export const PUBLIC_PROGRAMME_MAX_QUERY_LENGTH = 100;

export const programmeLanguageLabels: Record<CmsProgrammeLanguage, string> = {
  ar: 'Arabic',
  fr: 'French',
  en: 'English',
};

const programmeLanguageSearchLabels: Record<CmsProgrammeLanguage, string> = {
  ar: 'Arabic Arabe العربية',
  fr: 'French Français الفرنسية',
  en: 'English Anglais الإنجليزية',
};

export type ProgrammeDeliveryMode = (typeof programmeDeliveryModes)[number];

export type ProgrammeDiscoveryFilters = {
  query: string;
  school?: SchoolSlug;
  language?: CmsProgrammeLanguage;
  format?: ProgrammeDeliveryMode;
};

const paramsObjectSchema = z.record(z.string(), z.unknown());
const singleValueSchema = z.union([
  z.string(),
  z.tuple([z.string()]).transform(([value]) => value),
]);

function parseSingleParam(value: unknown, maxLength: number) {
  const parsed = singleValueSchema.safeParse(value);
  if (!parsed.success) return undefined;
  return parsed.data.trim().slice(0, maxLength);
}

export function foldProgrammeSearch(value: string) {
  return value
    .normalize('NFKD')
    .toLocaleLowerCase('en')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[-‐‑‒–—_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseProgrammeDiscoveryParams(
  value: unknown,
): ProgrammeDiscoveryFilters {
  const parsed = paramsObjectSchema.safeParse(value);
  if (!parsed.success) return { query: '' };

  const query =
    parseSingleParam(parsed.data.q, PUBLIC_PROGRAMME_MAX_QUERY_LENGTH) ?? '';
  const schoolValue = parseSingleParam(parsed.data.school, 32);
  const languageValue = parseSingleParam(parsed.data.language, 8);

  const school =
    schoolValue && isSchoolSlug(schoolValue) ? schoolValue : undefined;
  const languageResult = z
    .enum(PROGRAMME_LANGUAGE_CODES)
    .safeParse(languageValue);
  const formatResult = z
    .enum(programmeDeliveryModes)
    .safeParse(parseSingleParam(parsed.data.format, 16));
  const filters: ProgrammeDiscoveryFilters = { query };

  if (school) filters.school = school;
  if (languageResult.success) filters.language = languageResult.data;

  if (formatResult.success) filters.format = formatResult.data;
  return filters;
}

export function hasProgrammeDiscoveryFilters(
  filters: ProgrammeDiscoveryFilters,
) {
  return (
    filters.query.length > 0 ||
    filters.school !== undefined ||
    filters.language !== undefined ||
    filters.format !== undefined
  );
}

function textScore(programme: PublicCmsProgramme, foldedQuery: string) {
  if (!foldedQuery) return 0;

  const localizedCopies = (['ar', 'fr', 'en'] as const).map((locale) =>
    localizeProgrammePublicCopy(locale, programme),
  );
  const titles = localizedCopies.map((copy) => foldProgrammeSearch(copy.title));
  const summaries = localizedCopies.map((copy) =>
    foldProgrammeSearch(copy.summary),
  );
  const delivery = foldProgrammeSearch(
    (['ar', 'fr', 'en'] as const)
      .map(
        (locale) => localizeProgrammeDelivery(locale, programme.delivery) ?? '',
      )
      .join(' '),
  );
  const school = foldProgrammeSearch(
    (['ar', 'fr', 'en'] as const)
      .map((locale) => getSchools(locale)[programme.school].name)
      .join(' '),
  );
  const languageText = foldProgrammeSearch(
    programme.languages
      .map((code) => programmeLanguageSearchLabels[code])
      .join(' '),
  );
  const queryTerms = [...new Set(foldedQuery.split(' ').filter(Boolean))];
  const searchableText = [
    ...titles,
    ...summaries,
    school,
    delivery,
    languageText,
  ].join(' ');

  if (
    queryTerms.length > 1 &&
    queryTerms.some((term) => !searchableText.includes(term))
  ) {
    return 0;
  }

  let score = 0;
  if (titles.some((title) => title === foldedQuery)) score += 120;
  else if (titles.some((title) => title.startsWith(foldedQuery))) score += 90;
  else if (titles.some((title) => title.includes(foldedQuery))) score += 70;

  if (summaries.some((summary) => summary.includes(foldedQuery))) score += 30;
  if (school.includes(foldedQuery)) score += 20;
  if (delivery.includes(foldedQuery)) score += 10;
  if (languageText.includes(foldedQuery)) score += 10;

  if (score > 0 || queryTerms.length <= 1) return score;

  for (const term of queryTerms) {
    if (titles.some((title) => title === term)) score += 60;
    else if (titles.some((title) => title.startsWith(term))) score += 45;
    else if (titles.some((title) => title.includes(term))) score += 35;

    if (summaries.some((summary) => summary.includes(term))) score += 15;
    if (school.includes(term)) score += 10;
    if (delivery.includes(term)) score += 5;
    if (languageText.includes(term)) score += 5;
  }

  return score;
}

export function filterPublicProgrammes(
  programmes: readonly PublicCmsProgramme[],
  filters: ProgrammeDiscoveryFilters,
) {
  const foldedQuery = foldProgrammeSearch(filters.query);
  const eligible = programmes.filter(
    (programme) =>
      (!filters.school || programme.school === filters.school) &&
      (!filters.language || programme.languages.includes(filters.language)) &&
      (!filters.format ||
        normalizeProgrammeDelivery(programme.delivery) === filters.format),
  );

  let scored = eligible.flatMap((programme) => {
    const score = textScore(programme, foldedQuery);
    if (foldedQuery && score === 0) return [];
    return [{ programme, score }];
  });

  // Smart search fallback: when nothing matches literally, everyday words
  // ("my child does not listen", "قلق", "parler anglais") are mapped to the
  // topics and school they usually mean.
  // An explicit language or format in the query is a hard constraint, so the
  // fallback never widens "Leadership Arabic" to programmes in English.
  const constraintWords = new Set(
    foldProgrammeSearch(
      [
        ...Object.values(programmeLanguageSearchLabels),
        ...(['ar', 'fr', 'en'] as const).flatMap((locale) =>
          programmeDeliveryModes.map(
            (mode) => localizeProgrammeDelivery(locale, mode) ?? '',
          ),
        ),
      ].join(' '),
    ).split(' '),
  );
  const hasConstraint = foldedQuery
    .split(' ')
    .some((term) => term.length > 2 && constraintWords.has(term));

  if (foldedQuery && scored.length === 0 && !hasConstraint) {
    const intents = matchSearchIntents(foldedQuery);
    scored = eligible.flatMap((programme) => {
      const text = foldProgrammeSearch(
        (['ar', 'fr', 'en'] as const)
          .map((locale) => {
            const copy = localizeProgrammePublicCopy(locale, programme);
            return `${copy.title} ${copy.summary}`;
          })
          .join(' '),
      );
      const score = intents.reduce(
        (total, intent) =>
          total +
          (intent.topics.some((topic) =>
            text.includes(foldProgrammeSearch(topic)),
          )
            ? 25
            : 0) +
          (intent.school === programme.school ? 12 : 0),
        0,
      );
      return score > 0 ? [{ programme, score }] : [];
    });
  }

  return scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.programme.featured) - Number(a.programme.featured) ||
        a.programme.title.localeCompare(b.programme.title) ||
        a.programme._id.localeCompare(b.programme._id),
    )
    .map(({ programme }) => programme);
}
