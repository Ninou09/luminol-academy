import { describe, expect, it } from 'vitest';
import { getStudentCatalogue } from './catalogue';
import {
  catalogueSection,
  groupPsychologyProgrammes,
} from './catalogue-navigation';

describe('student catalogue navigation', () => {
  it('uses the concise overview for missing, repeated and unknown parameters', () => {
    for (const value of [
      undefined,
      '',
      'all',
      ['psychology', 'training'],
      'admin',
      '/courses/',
    ]) {
      expect(catalogueSection(value)).toBe('overview');
    }
  });
  it('accepts only the three schools and events', () => {
    for (const value of [
      'psychology',
      'languages',
      'training',
      'events',
      'overview',
    ]) {
      expect(catalogueSection(value)).toBe(value);
    }
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'groups every psychology programme once (%s)',
    (locale) => {
      const programmes = getStudentCatalogue(locale).programmes;
      const groups = groupPsychologyProgrammes(programmes);
      const grouped = groups.flatMap((group) => group.programmes);
      expect(grouped.map((item) => item.slug).sort()).toEqual(
        programmes
          .filter((item) => item.school === 'psychology')
          .map((item) => item.slug)
          .sort(),
      );
      expect(new Set(grouped.map((item) => item.slug)).size).toBe(
        grouped.length,
      );
      expect(
        groups
          .find((group) => group.id === 'children')
          ?.programmes.map((item) => item.slug),
      ).toContain('child-psychology-diagnosis-intervention');
      expect(
        groups
          .find((group) => group.id === 'therapies')
          ?.programmes.map((item) => item.slug),
      ).toContain('acceptance-commitment-therapy-act');
      expect(
        groups
          .find((group) => group.id === 'self-regulation')
          ?.programmes.map((item) => item.slug),
      ).toContain('self-hypnosis');
    },
  );
  it('does not silently hide future published psychology programmes', () => {
    const current = getStudentCatalogue('en').programmes[0]!;
    const groups = groupPsychologyProgrammes([
      { ...current, slug: 'future-psychology-course' },
    ]);
    expect(groups[0]?.id).toBe('other');
    expect(groups[0]?.programmes[0]?.slug).toBe('future-psychology-course');
  });
});
