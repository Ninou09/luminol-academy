import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getPortalAccountHref,
  getPortalHref,
  isPortalReady,
} from './portal-link';

describe('getPortalHref', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('opens the deployed learner portal in the visitor language', () => {
    expect(getPortalHref('ar')).toBe(
      'https://luminol-academy-portal.vercel.app/ar',
    );
  });

  it.each([
    'file:///tmp/site',
    'javascript:alert(1)',
    'https://a:b@example.com',
  ])('rejects invalid or credential-bearing portal origin %s', (url) => {
    vi.stubEnv('NEXT_PUBLIC_PORTAL_URL', url);
    expect(getPortalHref('ar')).toBe(
      'https://luminol-academy-portal.vercel.app/ar',
    );
  });

  it('uses the configured portal origin and ignores invalid values', () => {
    vi.stubEnv('NEXT_PUBLIC_PORTAL_URL', 'https://my.luminol.dz/whatever');
    expect(getPortalHref('fr')).toBe('https://my.luminol.dz/fr');
    vi.stubEnv('NEXT_PUBLIC_PORTAL_URL', 'not a url');
    expect(getPortalHref('en')).toBe(
      'https://luminol-academy-portal.vercel.app/en',
    );
  });
});

describe('public portal entry and readiness', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('keeps the language when preparing explicit entry routes', () => {
    expect(getPortalAccountHref('ar')).toBe('/ar/account');
    expect(getPortalHref('fr', 'sign-up')).toBe(
      'https://luminol-academy-portal.vercel.app/fr/sign-up',
    );
    expect(getPortalHref('en', 'sign-in')).toBe(
      'https://luminol-academy-portal.vercel.app/en/sign-in',
    );
  });

  it('keeps public registration unavailable unless explicitly enabled', () => {
    vi.stubEnv('LUMINOL_LEARNER_PORTAL_READY', undefined);
    expect(isPortalReady()).toBe(false);
    vi.stubEnv('LUMINOL_LEARNER_PORTAL_READY', 'true');
    expect(isPortalReady()).toBe(false);
    vi.stubEnv('LUMINOL_LEARNER_PORTAL_READY', '1');
    expect(isPortalReady()).toBe(true);
  });
});
