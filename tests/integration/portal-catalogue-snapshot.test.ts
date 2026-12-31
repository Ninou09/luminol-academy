import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import {
  catalogueSnapshot,
  getStudentCatalogue,
  hasCatalogueCourseAccess,
} from '../../apps/portal/lib/catalogue';

describe('public catalogue snapshot', () => {
  it('exactly matches the governed public website source', () => {
    expect(() =>
      execFileSync(
        process.execPath,
        ['scripts/generate-portal-catalogue.mjs', '--check'],
        { cwd: process.cwd(), timeout: 15_000 },
      ),
    ).not.toThrow();
    // The full generator starts TypeScript and Prettier in a subprocess;
    // retain a bounded deadline without failing on ordinary CI contention.
  }, 20_000);
  it('keeps canonical slugs, actual reviewed modules, and explicit unknown prices', () => {
    expect(catalogueSnapshot.programmes).toHaveLength(12);
    expect(catalogueSnapshot.programmes.map((p) => p.slug)).toContain(
      'acceptance-commitment-therapy-act',
    );
    expect(
      catalogueSnapshot.programmes.find(
        (p) => p.slug === 'cbt-techniques-course',
      )?.pricing,
    ).toBe('enquire');
    expect(
      catalogueSnapshot.programmes.find(
        (p) => p.slug === 'short-term-therapies',
      )?.school,
    ).toBe('training');
    expect(
      catalogueSnapshot.programmes.find(
        (p) => p.slug === 'short-term-therapies',
      )?.modules.en,
    ).toEqual([]);
    for (const locale of ['en', 'fr', 'ar'] as const) {
      const catalogue = getStudentCatalogue(locale);
      expect(catalogue.programmes).toHaveLength(12);
      expect(
        catalogue.programmes.find((p) => p.slug === 'cbt-techniques-course')
          ?.modules.length,
      ).toBeGreaterThan(0);
      expect(catalogue.events.some((e) => e.pricing === 'free')).toBe(true);
      expect(Object.keys(catalogue.schools)).toHaveLength(3);
    }
  });
  it('does not open a private course based on title or alias', () => {
    const slug = 'acceptance-commitment-therapy-act';
    expect(hasCatalogueCourseAccess(slug, [])).toBe(false);
    expect(
      hasCatalogueCourseAccess(slug, ['act-therapy-techniques-course']),
    ).toBe(false);
    expect(hasCatalogueCourseAccess(slug, [slug])).toBe(true);
  });
});
