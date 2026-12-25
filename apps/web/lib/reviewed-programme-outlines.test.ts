import { describe, expect, it } from 'vitest';
import { getCatalogueOutlines, getPaidTrainingRows } from './catalogue-entries';
import { luminolEvents } from './events';
import { getOutlineVariants } from './catalogue-facts';
import {
  canonicalReviewedProgrammeSlug,
  getReviewedProgrammeOutline,
  reviewedProgrammeOutlines,
  reviewedProgrammePath,
} from './reviewed-programme-outlines';

describe('reviewed programme editorial source mapping', () => {
  it('covers ten source syllabi and one academy event programme and preserves one canonical ACT page', () => {
    expect(reviewedProgrammeOutlines).toHaveLength(11);
    expect(
      new Set(reviewedProgrammeOutlines.map(({ slug }) => slug)).size,
    ).toBe(11);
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
        outline.sourceKind === 'academy-event'
          ? '/events#event-self-hypnosis'
          : `https://luminolacademy.nl/${outline.sourceSlug}`,
      );
      expect(outline.relatedSlugs).not.toContain(outline.slug);
      for (const slug of outline.relatedSlugs)
        expect(getReviewedProgrammeOutline(slug)).toBeTruthy();
      for (const locale of ['en', 'fr', 'ar'] as const) {
        expect(outline.title[locale]).toBeTruthy();
        expect(outline.summary[locale]).toBeTruthy();
        if (outline.sourceKind === 'published-outline')
          expect(outline.modules[locale].length).toBeGreaterThanOrEqual(4);
        expect(outline.learningFocus?.[locale]).toBeTruthy();
        expect(outline.discussionPrompt?.[locale]).toBeTruthy();
        expect(outline.modules[locale].length).toEqual(
          outline.modules.ar.length,
        );
      }
    }
  });

  it('keeps self-hypnosis content limited to the academy event and does not duplicate its card', () => {
    const hypnosis = getReviewedProgrammeOutline('self-hypnosis');
    const event = luminolEvents.find(({ id }) => id === 'self-hypnosis');
    expect(hypnosis).toMatchObject({
      sourceKind: 'academy-event',
      paid: true,
      title: event?.title,
      instructor: { en: 'Linda Guesmi', fr: 'Linda Guesmi', ar: 'ليندا قاسمي' },
    });
    expect(hypnosis?.instructorHref).toBeUndefined();
    expect(hypnosis?.modules.en).toEqual([]);
    expect(hypnosis?.audience.en).toEqual([]);
    expect(hypnosis?.benefits.en).toEqual([]);
    expect(getOutlineVariants('self-hypnosis', 'en')).toEqual([]);
    expect(event).toMatchObject({
      date: null,
      status: 'dateTbc',
      pageHref: '/programmes/self-hypnosis',
    });
    const query = { query: 'hypnosis self', school: 'psychology' } as const;
    expect(getCatalogueOutlines(query, null).map(({ slug }) => slug)).toEqual([
      'self-hypnosis',
    ]);
    expect(
      getPaidTrainingRows(
        luminolEvents,
        query,
        new Date('2026-12-25T18:00:00Z'),
        null,
      ),
    ).toEqual([]);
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
    expect(getCatalogueOutlines({ query: '' }, null)).toHaveLength(11);
    for (const slug of [
      'acceptance-commitment-therapy-act',
      'act-therapy-techniques-course',
    ]) {
      const entries = getCatalogueOutlines({ query: '' }, [
        { slug: { current: slug } },
      ]);
      expect(entries).toHaveLength(10);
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
