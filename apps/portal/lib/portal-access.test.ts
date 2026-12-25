import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isPortalAuthenticationReady,
  portalLocaleFromPath,
  portalRecoveryCopy,
} from './portal-access';

describe('learner access recovery', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('requires explicit readiness and a production publishable key', () => {
    vi.stubEnv('LUMINOL_LEARNER_PORTAL_READY', undefined);
    vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'pk_live_example');
    expect(isPortalAuthenticationReady()).toBe(false);
    vi.stubEnv('LUMINOL_LEARNER_PORTAL_READY', '1');
    vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'pk_test_example');
    expect(isPortalAuthenticationReady()).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', undefined);
    expect(isPortalAuthenticationReady()).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'pk_live_example');
    expect(isPortalAuthenticationReady()).toBe(true);
  });
  it('localizes a safe recovery state without showing raw exceptions', () => {
    expect(portalLocaleFromPath('/fr/finance')).toBe('fr');
    expect(portalLocaleFromPath('/ar/account')).toBe('ar');
    expect(portalLocaleFromPath('/account')).toBe('en');
    for (const locale of ['en', 'fr', 'ar'] as const) {
      expect(portalRecoveryCopy[locale].contact).not.toBe('');
      expect(portalRecoveryCopy[locale].syncBody).not.toContain(
        'AuthorizationError',
      );
    }
  });
});
