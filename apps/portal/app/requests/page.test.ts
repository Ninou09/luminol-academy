import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { getStudentCatalogue } from '../../lib/catalogue';
import {
  getStudentRequestSubject,
  consultationRequestSlug,
} from '../../lib/student-enquiry';

describe('account-first request picker', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'uses only supported exact subjects in %s',
    (locale) => {
      const entries = getStudentCatalogue(locale).programmes.filter(
        (entry) => entry.sourceKind === 'published-outline',
      );
      expect(entries).toHaveLength(10);
      for (const entry of entries) {
        expect(getStudentRequestSubject(entry.slug, locale)?.title).toBe(
          entry.title,
        );
      }
      expect(
        getStudentRequestSubject(consultationRequestSlug, locale)?.consultation,
      ).toBe(true);
      expect(
        getStudentRequestSubject('short-term-therapies', locale),
      ).toBeNull();
      expect(getStudentRequestSubject('self-hypnosis', locale)).toBeNull();
    },
  );
  it('keeps new account requests behind the existing rollout and explicit consent', async () => {
    const source = await readFile(
      new URL('./page.tsx', import.meta.url),
      'utf8',
    );
    expect(source).toContain(
      'const enabled = student && studentEnquiriesEnabled();',
    );
    expect(source).toContain('action={submitStudentEnquiry}');
    expect(source).toContain('name="consent"');
    expect(source).toContain('method="get"');
    expect(source).not.toContain('name="email"');
  });
});
