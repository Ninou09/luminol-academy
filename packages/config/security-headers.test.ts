import { describe, expect, it } from 'vitest';
import {
  adminProtectedResponseSource,
  privateCacheHeaders,
  privateDiscoveryHeaders,
  publicWebsiteSecurityHeaders,
  securityHeaders,
} from './security-headers.mjs';

describe('protected response caching', () => {
  it('keeps protected pages private while excluding versioned static assets', () => {
    expect(adminProtectedResponseSource).toContain('_next/static');
    expect(adminProtectedResponseSource).toContain('_next/image');
    expect(privateCacheHeaders).toContainEqual({
      key: 'Cache-Control',
      value: 'private, no-store, max-age=0',
    });
  });
});

describe('private content discovery boundaries', () => {
  it('sets non-indexable HTTP headers only for the private response policy', () => {
    expect(privateDiscoveryHeaders).toEqual([
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ]);
    expect(publicWebsiteSecurityHeaders).not.toContainEqual(
      expect.objectContaining({ key: 'X-Robots-Tag' }),
    );
  });
});

describe('private application resource policy', () => {
  function directives(headers: { key: string; value: string }[]) {
    const policy = headers.find(
      (header) => header.key === 'Content-Security-Policy',
    )!.value;
    return Object.fromEntries(
      policy
        .split('; ')
        .map((line) => [line.split(' ')[0], line.split(' ').slice(1)]),
    );
  }

  it('restricts staff and learner image requests and retains official Clerk protection endpoints', () => {
    const privatePolicy = directives(securityHeaders);
    expect(privatePolicy['img-src']).toEqual([
      "'self'",
      'data:',
      'blob:',
      'https://img.clerk.com',
    ]);
    expect(privatePolicy['script-src']).toContain(
      'https://*.protect.clerk.com',
    );
    expect(privatePolicy['connect-src']).toContain(
      'https://*.protect.clerk.com:*',
    );
    expect(privatePolicy['frame-src']).toContain('https://*.protect.clerk.com');
    expect(privatePolicy['connect-src']).toContain('https://img.clerk.com');
    expect(privatePolicy['frame-ancestors']).toEqual(["'none'"]);
  });

  it('leaves public map and visual resource behavior unchanged', () => {
    const publicPolicy = directives(publicWebsiteSecurityHeaders);
    expect(publicPolicy['img-src']).toContain('https:');
    expect(publicPolicy['connect-src']).toContain(
      'https://photon.komoot.io/api/',
    );
    expect(publicPolicy['connect-src']).toContain(
      'https://routing.openstreetmap.de/routed-car/',
    );
    expect(publicPolicy['frame-ancestors']).toEqual(["'none'"]);
  });
});
