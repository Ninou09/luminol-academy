export type EnquiryCampaignAttribution = {
  landingPath?: string | undefined;
  utmSource?: string | undefined;
  utmMedium?: string | undefined;
  utmCampaign?: string | undefined;
  utmContent?: string | undefined;
};

const CAMPAIGN_VALUE_LIMIT = 160;
const LANDING_PATH_LIMIT = 240;

// Only public marketing pages are attribution context. Never carry certificate
// identifiers, private account/request paths, tokens or unknown paths into CRM.
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const topLevel = new Set([
  'about',
  'approach',
  'consultations',
  'contact',
  'events',
  'journal',
  'legal',
  'privacy',
  'programmes',
  'psy-library',
  'schools',
  'search',
  'workshops',
]);

export function publicEnquiryLandingPath(value?: string | null) {
  const path = value?.trim();
  if (!path || path.length > LANDING_PATH_LIMIT || !/^\/(?!\/)/.test(path))
    return undefined;
  const relative = path.replace(/^\/(?:en|fr|ar)(?=\/|$)/, '') || '/';
  if (relative === '/') return path;
  // The actual public route structure has only named sections and one slug.
  const parts = relative.replace(/\/$/, '').slice(1).split('/');
  const [section, entry] = parts;
  if (!section || !topLevel.has(section) || parts.length > 2) return undefined;
  if (parts.length === 1) return path;
  if (!entry || !slug.test(entry) || entry.length > 96) return undefined;
  if (section === 'programmes' || section === 'journal') return path;
  if (section === 'about' && entry === 'founder') return path;
  if (section === 'psy-library' && entry === 'visual-resources') return path;
  if (
    section === 'schools' &&
    ['psychology', 'languages', 'training'].includes(entry)
  )
    return path;
  if (section === 'legal' && ['refunds', 'terms', 'cookies'].includes(entry))
    return path;
  if (section === 'workshops' && entry === 'family-after-trauma') return path;
  return undefined;
}

function campaignLabel(value?: string | null) {
  const normalized = value?.trim();
  // Accept multilingual campaign labels, but not email addresses, URLs, query
  // strings or hidden/control characters. This is not exhaustive PII detection.
  if (!normalized || !/^[\p{L}\p{M}\p{N}\p{Pd} ._+:]+$/u.test(normalized))
    return undefined;
  return normalized.slice(0, CAMPAIGN_VALUE_LIMIT);
}

export function sanitizeEnquiryAttribution(
  values: EnquiryCampaignAttribution,
): EnquiryCampaignAttribution {
  return {
    landingPath: publicEnquiryLandingPath(values.landingPath),
    utmSource: campaignLabel(values.utmSource),
    utmMedium: campaignLabel(values.utmMedium),
    utmCampaign: campaignLabel(values.utmCampaign),
    utmContent: campaignLabel(values.utmContent),
  };
}

function isGenericContactPath(pathname: string) {
  return /^\/(?:(?:ar|fr|en)\/)?contact\/?$/i.test(pathname);
}

export function getSameOriginReferrerPath(
  referrer: string,
  origin: string,
): string | undefined {
  if (!referrer.trim() || !origin.trim()) return undefined;
  try {
    const url = new URL(referrer);
    if (url.origin !== new URL(origin).origin) return undefined;
    return publicEnquiryLandingPath(url.pathname);
  } catch {
    return undefined;
  }
}

export function getCurrentEnquiryAttribution(location: {
  pathname: string;
  search: string;
  referrerPathname?: string | undefined;
}): EnquiryCampaignAttribution {
  const search = new URLSearchParams(location.search);
  const safeReferrer = publicEnquiryLandingPath(location.referrerPathname);
  const landingPath =
    isGenericContactPath(location.pathname) && safeReferrer
      ? safeReferrer
      : location.pathname;
  // Ignore ambiguous duplicate campaign tags rather than arbitrarily selecting one.
  const tag = (name: string) => {
    const values = search.getAll(name);
    return values.length === 1 ? values[0] : undefined;
  };
  return sanitizeEnquiryAttribution({
    landingPath,
    utmSource: tag('utm_source'),
    utmMedium: tag('utm_medium'),
    utmCampaign: tag('utm_campaign'),
    utmContent: tag('utm_content'),
  });
}
