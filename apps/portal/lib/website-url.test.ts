import { afterEach, describe, expect, it, vi } from 'vitest';

import { getWebsiteHref, resolveWebsiteOrigin } from './website-url';

afterEach(() => vi.unstubAllEnvs());

describe('portal public website links', () => {
  it('uses the canonical public domain for all localized destinations', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://academy.example.com/path');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://portal.example.com');
    expect(getWebsiteHref('en')).toBe('https://academy.example.com/en');
    expect(getWebsiteHref('fr', '/privacy')).toBe(
      'https://academy.example.com/fr/privacy',
    );
    expect(getWebsiteHref('ar', '/legal/terms')).toBe(
      'https://academy.example.com/ar/legal/terms',
    );
    expect(getWebsiteHref('ar', '/#schools')).toBe(
      'https://academy.example.com/ar#schools',
    );
    expect(getWebsiteHref('en', '/certificates/example')).toBe(
      'https://academy.example.com/en/certificates/example',
    );
  });

  it('preserves the existing APP_URL override when SITE_URL is absent', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://academy.example.com');
    expect(resolveWebsiteOrigin()).toBe('https://academy.example.com');
  });

  it.each([
    'file:///tmp/site',
    'javascript:alert(1)',
    'https://a:b@example.com',
    'invalid',
  ])('rejects invalid origin %s', (origin) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', origin);
    expect(resolveWebsiteOrigin()).toBe(
      'https://luminol-academy-web.vercel.app',
    );
  });
});
