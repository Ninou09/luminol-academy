import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FALLBACK_PUBLIC_SITE_URL,
  resolvePublicSiteOrigin,
  resolvePublicSiteUrl,
} from './site-url';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('public site URL resolution', () => {
  it('uses a single origin for metadata and the sitemap', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://academy.example.com/base/');

    expect(resolvePublicSiteUrl().toString()).toBe(
      'https://academy.example.com/',
    );
    expect(resolvePublicSiteOrigin()).toBe('https://academy.example.com');
  });

  it.each([
    'file:///tmp/site',
    'javascript:alert(1)',
    'https://user:pass@academy.example.com',
  ])('rejects invalid public identity %s', (url) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', url);
    expect(resolvePublicSiteOrigin()).toBe(FALLBACK_PUBLIC_SITE_URL);
  });

  it('falls back safely when the configured URL is malformed', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'not a url');

    expect(resolvePublicSiteUrl().toString()).toBe(
      `${FALLBACK_PUBLIC_SITE_URL}/`,
    );
    expect(resolvePublicSiteOrigin()).toBe(FALLBACK_PUBLIC_SITE_URL);
  });
});
