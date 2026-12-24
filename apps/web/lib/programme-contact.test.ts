import { describe, expect, it } from 'vitest';

import {
  buildProgrammeContactHref,
  buildSchoolContactHref,
} from './programme-contact';

describe('programme contact hrefs', () => {
  it('preserves the programme slug across localized contact routes', () => {
    expect(buildProgrammeContactHref('en', 'example-programme')).toBe(
      '/en/contact?programme=example-programme',
    );
    expect(buildProgrammeContactHref('fr', 'example-programme')).toBe(
      '/fr/contact?programme=example-programme',
    );
    expect(buildProgrammeContactHref('ar', 'example-programme')).toBe(
      '/ar/contact?programme=example-programme',
    );
  });

  it('encodes unexpected slug characters rather than leaking raw query syntax', () => {
    expect(buildProgrammeContactHref('en', 'programme & cohort')).toBe(
      '/en/contact?programme=programme+%26+cohort',
    );
  });
});

describe('school enquiry links', () => {
  it.each(['ar', 'en', 'fr'] as const)(
    'leads directly to the %s form, including without a selected school',
    (locale) => {
      expect(buildSchoolContactHref(locale)).toBe(
        `/${locale}/contact#contact-form`,
      );
      for (const school of ['psychology', 'languages', 'training'] as const) {
        expect(buildSchoolContactHref(locale, school)).toBe(
          `/${locale}/contact?school=${school}#contact-form`,
        );
      }
    },
  );
});
