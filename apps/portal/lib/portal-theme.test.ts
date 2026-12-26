import { describe, expect, it } from 'vitest';
import {
  parsePortalTheme,
  portalThemeCookie,
  PORTAL_THEME_COOKIE,
  PORTAL_THEME_MAX_AGE,
} from './portal-theme';
describe('device theme preference', () => {
  it('only accepts the two supported values; malformed cookies default to light', () => {
    expect(parsePortalTheme('dark')).toBe('dark');
    expect(parsePortalTheme('light')).toBe('light');
    for (const invalid of [undefined, null, '', 'DARK', '<script>', 'system'])
      expect(parsePortalTheme(invalid)).toBe('light');
  });
  it('stores the non-sensitive theme at device origin, including locale transitions', () => {
    expect(portalThemeCookie('dark', true)).toBe(
      `${PORTAL_THEME_COOKIE}=dark; Max-Age=${PORTAL_THEME_MAX_AGE}; Path=/; SameSite=Lax; Secure`,
    );
    expect(portalThemeCookie('light', false)).not.toContain('Secure');
    expect(portalThemeCookie('light', false)).not.toContain('Domain');
  });
});
