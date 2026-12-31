import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getPublicProgrammesMock } = vi.hoisted(() => ({
  getPublicProgrammesMock: vi.fn(),
}));

vi.mock('../lib/sanity', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sanity')>()),
  getPublicProgrammes: getPublicProgrammesMock,
}));

import sitemap from './sitemap';

const fallbackOrigin = 'https://luminol-academy-web.vercel.app';

beforeEach(() => {
  getPublicProgrammesMock.mockResolvedValue(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('public sitemap localization', () => {
  it.each(['VERCEL_ENV', 'LUMINOL_PUBLIC_NOINDEX'])(
    'omits URLs from staging (%s)',
    async (key) => {
      vi.stubEnv(key, key === 'VERCEL_ENV' ? 'preview' : '1');
      expect(await sitemap()).toEqual([]);
      expect(getPublicProgrammesMock).not.toHaveBeenCalled();
    },
  );

  it('does not silently replace programme URLs with a partial sitemap during an upstream outage', async () => {
    getPublicProgrammesMock.mockRejectedValue(new Error('CMS unavailable'));
    await expect(sitemap()).rejects.toThrow('CMS unavailable');
    expect(getPublicProgrammesMock).toHaveBeenCalledWith(undefined, true);
  });

  it('cross-references every supported language with absolute URLs', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://academy.example.com/path');

    const entries = await sitemap();
    const frenchAbout = entries.find(
      (entry) => entry.url === 'https://academy.example.com/fr/about',
    );
    const arabicConsultations = entries.find(
      (entry) => entry.url === 'https://academy.example.com/ar/consultations',
    );

    expect(entries).toHaveLength(93);
    for (const locale of ['en', 'fr', 'ar']) {
      expect(entries).toContainEqual(
        expect.objectContaining({
          url: `https://academy.example.com/${locale}/legal/refunds`,
        }),
      );
      expect(entries).toContainEqual(
        expect.objectContaining({
          url: `https://academy.example.com/${locale}/events`,
        }),
      );
      expect(entries).toContainEqual(
        expect.objectContaining({
          url: `https://academy.example.com/${locale}/psy-library`,
        }),
      );
      expect(entries).toContainEqual(
        expect.objectContaining({
          url: `https://academy.example.com/${locale}/psy-library/visual-resources`,
        }),
      );
    }
    expect(frenchAbout?.alternates?.languages).toEqual({
      ar: 'https://academy.example.com/ar/about',
      fr: 'https://academy.example.com/fr/about',
      en: 'https://academy.example.com/en/about',
      'x-default': 'https://academy.example.com/en/about',
    });
    const founder = entries.find(
      (entry) => entry.url === 'https://academy.example.com/en/about/founder',
    );
    expect(founder?.alternates?.languages).toEqual({
      ar: 'https://academy.example.com/ar/about/founder',
      fr: 'https://academy.example.com/fr/about/founder',
      en: 'https://academy.example.com/en/about/founder',
      'x-default': 'https://academy.example.com/en/about/founder',
    });
    expect(arabicConsultations?.alternates?.languages).toEqual({
      ar: 'https://academy.example.com/ar/consultations',
      fr: 'https://academy.example.com/fr/consultations',
      en: 'https://academy.example.com/en/consultations',
      'x-default': 'https://academy.example.com/en/consultations',
    });
  });

  it('lists editorial courses in every locale without duplicating the ACT alias', async () => {
    const entries = await sitemap();
    for (const locale of ['en', 'fr', 'ar']) {
      const expected = [
        'cbt-techniques-course',
        'eft-training-course',
        'marriage-counseling-course',
        'family-counselor-course',
        'schema-therapy-course',
        'learning-difficulties-course',
        'child-psychology-diagnosis-intervention',
        'acceptance-commitment-therapy-act',
        'effective-parenting-program',
        'learning-difficulties-parents-teachers',
        'self-hypnosis',
      ];
      for (const slug of expected)
        expect(
          entries.filter(
            (entry) =>
              new URL(entry.url).pathname === `/${locale}/programmes/${slug}`,
          ),
        ).toHaveLength(1);
    }
    expect(
      entries.some(({ url }) => url.endsWith('/act-therapy-techniques-course')),
    ).toBe(false);
  });

  it('keeps the safe fallback origin when the configured site URL is invalid', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'not a url');

    const entries = await sitemap();
    const arabicHome = entries.find(
      (entry) => entry.url === `${fallbackOrigin}/ar`,
    );

    expect(arabicHome?.alternates?.languages).toEqual({
      ar: `${fallbackOrigin}/ar`,
      fr: `${fallbackOrigin}/fr`,
      en: `${fallbackOrigin}/en`,
      'x-default': `${fallbackOrigin}/en`,
    });
  });

  it('adds governed programme detail routes with localized alternates', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://academy.example.com');
    getPublicProgrammesMock.mockResolvedValue([
      {
        slug: { current: 'acceptance-commitment-therapy-act' },
        updatedAt: '2026-11-26T10:30:00Z',
      },
      { slug: { current: '../draft-programme' } },
      { slug: { current: 'act-therapy-techniques-course' } },
    ]);

    const entries = await sitemap();
    const arabicAct = entries.find(
      (entry) =>
        entry.url ===
        'https://academy.example.com/ar/programmes/acceptance-commitment-therapy-act',
    );

    expect(arabicAct?.lastModified).toBe('2026-11-26T10:30:00Z');
    expect(arabicAct?.alternates?.languages).toEqual({
      ar: 'https://academy.example.com/ar/programmes/acceptance-commitment-therapy-act',
      fr: 'https://academy.example.com/fr/programmes/acceptance-commitment-therapy-act',
      en: 'https://academy.example.com/en/programmes/acceptance-commitment-therapy-act',
      'x-default':
        'https://academy.example.com/en/programmes/acceptance-commitment-therapy-act',
    });
    expect(
      entries.some((entry) =>
        entry.url.endsWith('/act-therapy-techniques-course'),
      ),
    ).toBe(false);
    expect(entries.some((entry) => entry.url.includes('draft-programme'))).toBe(
      false,
    );
  });
});
