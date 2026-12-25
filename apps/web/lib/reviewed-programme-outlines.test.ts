import { describe, expect, it } from 'vitest';
import { getCatalogueOutlines } from './catalogue-entries';
import { getOutlineVariants } from './catalogue-facts';
import {
  canonicalReviewedProgrammeSlug,
  getReviewedProgrammeOutline,
  reviewedProgrammeOutlines,
  reviewedProgrammePath,
} from './reviewed-programme-outlines';

describe('reviewed programme editorial source mapping', () => {
  it('covers ten independent programmes and preserves one canonical ACT page', () => {
    expect(reviewedProgrammeOutlines).toHaveLength(10);
    expect(
      new Set(reviewedProgrammeOutlines.map(({ slug }) => slug)).size,
    ).toBe(10);
    expect(reviewedProgrammePath('act-therapy-techniques-course')).toBe(
      '/programmes/acceptance-commitment-therapy-act',
    );
    expect(canonicalReviewedProgrammeSlug('cbt-techniques-course')).toBe(
      'cbt-techniques-course',
    );
  });

  it('uses only exact published source IDs for informational lookups', () => {
    expect(
      getReviewedProgrammeOutline('act-therapy-techniques-course'),
    ).toBeUndefined();
    expect(getReviewedProgrammeOutline('../private')).toBeUndefined();
    expect(getReviewedProgrammeOutline('unrecognised')).toBeUndefined();
    for (const outline of reviewedProgrammeOutlines) {
      expect(getReviewedProgrammeOutline(outline.slug)).toEqual(outline);
      expect(outline.sourceHref).toBe(
        `https://luminolacademy.nl/${outline.sourceSlug}`,
      );
      expect(outline.relatedSlugs).not.toContain(outline.slug);
      for (const slug of outline.relatedSlugs)
        expect(getReviewedProgrammeOutline(slug)).toBeTruthy();
      for (const locale of ['en', 'fr', 'ar'] as const) {
        expect(outline.title[locale]).toBeTruthy();
        expect(outline.summary[locale]).toBeTruthy();
        expect(outline.modules[locale].length).toBeGreaterThanOrEqual(4);
        expect(outline.modules[locale].length).toEqual(
          outline.modules.ar.length,
        );
      }
    }
  });

  it('does not infer eligibility or hours from ambiguous or missing source content', () => {
    expect(
      getReviewedProgrammeOutline('schema-therapy-course')?.audience.en,
    ).toEqual([]);
    expect(
      getReviewedProgrammeOutline('effective-parenting-program')?.audience.en,
    ).toEqual([]);
    expect(getOutlineVariants('eft-training-course', 'en')).toEqual([
      { mode: 'IN_PERSON', label: 'In person', duration: '2 days' },
      { mode: 'ONLINE', label: 'Online', duration: null },
    ]);
    expect(getOutlineVariants('effective-parenting-program', 'en')).toEqual([
      { mode: 'ONLINE', label: 'Online', duration: null },
    ]);
    expect(
      getOutlineVariants('acceptance-commitment-therapy-act', 'en'),
    ).toEqual(getOutlineVariants('act-therapy-techniques-course', 'en'));
  });

  it('keeps reference-only outlines separate from CMS enrolment and deduplicates titles', () => {
    expect(getCatalogueOutlines({ query: '' }, null)).toHaveLength(10);
    for (const slug of [
      'acceptance-commitment-therapy-act',
      'act-therapy-techniques-course',
    ]) {
      const entries = getCatalogueOutlines({ query: '' }, [
        { slug: { current: slug } },
      ]);
      expect(entries).toHaveLength(9);
      expect(
        entries.some(
          ({ slug }) => slug === 'acceptance-commitment-therapy-act',
        ),
      ).toBe(false);
    }
    expect(
      getCatalogueOutlines({ query: 'Rey' }, []).map(({ slug }) => slug),
    ).toContain('learning-difficulties-course');
    expect(
      getCatalogueOutlines({ query: '', school: 'languages' }, []),
    ).toEqual([]);
  });
});
