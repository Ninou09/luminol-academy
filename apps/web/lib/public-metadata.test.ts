import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildPublicMetadata } from './public-metadata';

vi.mock('./social-preview-metadata', () => ({
  getSocialPreviewImage: () => '/social-preview.png',
}));

const copy = { title: 'Academy', description: 'Public academy information' };
afterEach(() => vi.unstubAllEnvs());

describe('public metadata', () => {
  it('keeps canonical and locale alternates on the same origin even with a configured path', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://academy.example.com/base/');
    const metadata = buildPublicMetadata('fr', '/about/founder', copy);
    expect(metadata.alternates).toEqual({
      canonical: 'https://academy.example.com/fr/about/founder',
      languages: {
        ar: 'https://academy.example.com/ar/about/founder',
        fr: 'https://academy.example.com/fr/about/founder',
        en: 'https://academy.example.com/en/about/founder',
        'x-default': 'https://academy.example.com/en/about/founder',
      },
    });
    expect(metadata.openGraph?.url).toBe(
      'https://academy.example.com/fr/about/founder',
    );
  });
  it('makes staging pages non-indexable without suppressing production pages', () => {
    vi.stubEnv('LUMINOL_PUBLIC_NOINDEX', '1');
    expect(buildPublicMetadata('en', '/', copy).robots).toEqual({
      index: false,
      follow: true,
    });
    vi.stubEnv('LUMINOL_PUBLIC_NOINDEX', '0');
    expect(buildPublicMetadata('en', '/', copy).robots).toBeUndefined();
  });
  it('preserves explicit noindex for editorial drafts', () => {
    expect(
      buildPublicMetadata('en', '/journal/draft', copy, { noindex: true })
        .robots,
    ).toEqual({ index: false, follow: true });
  });
});
