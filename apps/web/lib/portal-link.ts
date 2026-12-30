import type { Locale } from '@luminol/localization';

/** The learner portal is its own Vercel project; override with NEXT_PUBLIC_PORTAL_URL. */
const fallbackPortalUrl = 'https://luminol-academy-portal.vercel.app';

export function getPortalHref(locale: Locale) {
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
  return `${origin}/${locale}`;
}

export const portalLabel = {
  en: 'My account',
  fr: 'Mon espace',
  ar: 'حسابي',
} as const satisfies Record<Locale, string>;

// This is the current portal's supported information-request catalogue.
// Event-only and specialist waitlist requests remain in the public form.
const portalProgrammeSlugs = new Set([
  'cbt-techniques-course',
  'eft-training-course',
  'marriage-counseling-course',
  'family-counselor-course',
  'schema-therapy-course',
  'learning-difficulties-course',
  'child-psychology-diagnosis-intervention',
  'acceptance-commitment-therapy-act',
  'effective-parenting-program',
  'learning-difficulties-parents-teachers',
]);

export function getPortalRequestHref(
  locale: Locale,
  subject?: string,
  consultation = false,
) {
  const base = getPortalHref(locale) + '/requests';
  const slug =
    subject === 'act-therapy-techniques-course'
      ? 'acceptance-commitment-therapy-act'
      : subject;
  const programme = consultation
    ? 'psychology-consultation'
    : slug && portalProgrammeSlugs.has(slug)
      ? slug
      : null;
  return programme ? base + '?programme=' + programme : base;
}
