import { localizeHref, type Locale } from '@luminol/localization';

/** The learner portal is its own Vercel project; override with NEXT_PUBLIC_PORTAL_URL. */
const fallbackPortalUrl = 'https://luminol-academy-portal.vercel.app';

export function getPortalHref(locale: Locale, entry?: 'sign-in' | 'sign-up') {
  let origin = fallbackPortalUrl;
  try {
    const url = new URL(
      process.env.NEXT_PUBLIC_PORTAL_URL?.trim() || fallbackPortalUrl,
    );
    if (
      ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      origin = url.origin;
  } catch {
    // keep the fallback
  }
  return `${origin}/${locale}${entry ? `/${entry}` : ''}`;
}

export const portalLabel = {
  en: 'My account',
  fr: 'Mon espace',
  ar: 'حسابي',
} as const satisfies Record<Locale, string>;

/** The public entry explains availability before a visitor reaches Clerk. */
export function getPortalAccountHref(locale: Locale) {
  return localizeHref(locale, '/account');
}

/** An operator enables this only after production Clerk and sync are verified. */
export function isPortalReady() {
  return process.env.LUMINOL_LEARNER_PORTAL_READY === '1';
}
