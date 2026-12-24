import { localizeHref, type Locale } from '@luminol/localization';

const fallbackWebsiteUrl = 'https://luminol-academy-web.vercel.app';

/** One origin for portal links back to public website, including legal pages. */
export function resolveWebsiteOrigin(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();
  try {
    const url = new URL(configured || fallbackWebsiteUrl);
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return fallbackWebsiteUrl;
    return url.origin;
  } catch {
    return fallbackWebsiteUrl;
  }
}

export function getWebsiteHref(locale: Locale, pathname = '/'): string {
  return new URL(localizeHref(locale, pathname), resolveWebsiteOrigin()).href;
}
