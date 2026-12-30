export const PORTAL_THEME_COOKIE = 'luminol_portal_theme';
export const PORTAL_THEME_MAX_AGE = 60 * 60 * 24 * 365;
export type PortalTheme = 'light' | 'dark';

export function parsePortalTheme(value: unknown): PortalTheme {
  return value === 'dark' ? 'dark' : 'light';
}

/** A device preference only; never used for identity or authorization. */
export function portalThemeCookie(theme: PortalTheme, secure: boolean): string {
  return `${PORTAL_THEME_COOKIE}=${theme}; Max-Age=${PORTAL_THEME_MAX_AGE}; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
}
