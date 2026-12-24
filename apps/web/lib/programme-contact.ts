import { localizeHref, type Locale } from '@luminol/localization';
import type { SchoolSlug } from './schools';

/** Only carry the chosen public school, never a visitor’s search text. */
export function buildSchoolContactHref(locale: Locale, school?: SchoolSlug) {
  const query = school ? `?school=${school}` : '';
  return localizeHref(locale, `/contact${query}#contact-form`);
}

export function buildProgrammeContactHref(
  locale: Locale,
  programmeSlug: string,
) {
  const contactHref = localizeHref(locale, '/contact');
  const params = new URLSearchParams({ programme: programmeSlug });

  return `${contactHref}?${params.toString()}`;
}
