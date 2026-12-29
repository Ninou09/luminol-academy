import { afterEach, describe, expect, it, vi } from 'vitest';

import { getPortalHref, getPortalRequestHref } from './portal-link';

afterEach(() => vi.unstubAllEnvs());

describe('getPortalHref', () => {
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

describe('account request entry links', () => {
  it('routes known programme and consultation topics without personal data', () => {
    expect(getPortalRequestHref('fr', 'act-therapy-techniques-course')).toBe(
      'https://luminol-academy-portal.vercel.app/fr/requests?programme=acceptance-commitment-therapy-act',
    );
    expect(getPortalRequestHref('ar', undefined, true)).toBe(
      'https://luminol-academy-portal.vercel.app/ar/requests?programme=psychology-consultation',
    );
  });
  it.each([
    'short-term-therapies',
    'self-hypnosis',
    'https://other.example/?email=x',
    'private@example.test',
  ])('does not forward unsupported or external subjects (%s)', (subject) => {
    expect(getPortalRequestHref('en', subject)).toBe(
      'https://luminol-academy-portal.vercel.app/en/requests',
    );
  });
});
