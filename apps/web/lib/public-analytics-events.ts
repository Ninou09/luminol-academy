export const analyticsChoiceKey = 'luminol:analytics-choice:v1';
export const analyticsChoiceChange = 'luminol:analytics-choice';
export type AnalyticsChoice = 'accepted' | 'declined';
let current: AnalyticsChoice | null = null;
let memoryOnly = false;

export const publicEvents = {
  programmeOpened: 'Programme opened',
  programmeViewed: 'Programme viewed',
  programmeEnquiryOpened: 'Programme enquiry opened',
  consultationOpened: 'Consultation CTA clicked',
  enquiryStarted: 'Enquiry started',
  enquirySubmitted: 'Enquiry submitted',
  programmeEnquirySubmitted: 'Programme enquiry submitted',
  eventRegistration: 'Event registration',
  calendarDownload: 'Calendar download',
} as const;
export const aiReferralEvents = {
  chatgpt: 'AI referral: ChatGPT',
  gemini: 'AI referral: Gemini',
  perplexity: 'AI referral: Perplexity',
  copilot: 'AI referral: Copilot',
} as const;
type AiReferralEvent = (typeof aiReferralEvents)[keyof typeof aiReferralEvents];
export type PublicEvent =
  (typeof publicEvents)[keyof typeof publicEvents] | AiReferralEvent;
const actionEvents = new Set<string>(Object.values(publicEvents));
const allowedEvents = new Set<string>([
  ...actionEvents,
  ...Object.values(aiReferralEvents),
]);

const referralHosts = new Map<string, AiReferralEvent>([
  ['chatgpt.com', aiReferralEvents.chatgpt],
  ['chat.openai.com', aiReferralEvents.chatgpt],
  ['gemini.google.com', aiReferralEvents.gemini],
  ['perplexity.ai', aiReferralEvents.perplexity],
  ['www.perplexity.ai', aiReferralEvents.perplexity],
  ['copilot.microsoft.com', aiReferralEvents.copilot],
]);
const referralTags = new Map<string, AiReferralEvent>([
  ...referralHosts,
  ['chatgpt', aiReferralEvents.chatgpt],
  ['gemini', aiReferralEvents.gemini],
  ['perplexity', aiReferralEvents.perplexity],
  ['copilot', aiReferralEvents.copilot],
]);
const attributedDocuments = new WeakSet<Document>();

function parseWebUrl(value: string) {
  try {
    const url = new URL(value);
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return null;
    return url;
  } catch {
    return null;
  }
}

// Derive a coarse signal, not a verified user origin. Never output the input
// URL, referrer, campaign values, search terms, or an unknown source. Generic
// search engine traffic, conflicting signals and duplicate source tags are
// intentionally unclassified.
export function identifyAiReferral(
  landingUrl: string,
  referrer: string,
): AiReferralEvent | null {
  const landing = parseWebUrl(landingUrl);
  if (!landing) return null;
  const tags = landing.searchParams.getAll('utm_source');
  if (tags.length > 1) return null;
  const tag = tags[0] !== undefined ? referralTags.get(tags[0]) : undefined;
  if (tags.length && !tag) return null;
  if (!referrer) return tag ?? null;
  const source = parseWebUrl(referrer);
  if (
    !source ||
    source.protocol !== 'https:' ||
    source.port ||
    source.origin === landing.origin
  )
    return null;
  const host = referralHosts.get(source.hostname);
  return host && (!tag || host === tag) ? host : null;
}

type AnalyticsWindow = Window & {
  va?: (command: string, value: unknown) => void;
  vaq?: unknown[][];
};

export function getAnalyticsChoice(): AnalyticsChoice | null {
  if (memoryOnly) return current;
  try {
    const value = localStorage.getItem(analyticsChoiceKey);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return current;
  }
}

export function storeAnalyticsChoice(choice: AnalyticsChoice) {
  current = choice;
  try {
    localStorage.setItem(analyticsChoiceKey, choice);
    memoryOnly = false;
  } catch {
    // Reads can still succeed when writes are blocked. Respect this document's
    // decision (especially a withdrawal) instead of reading stale consent.
    memoryOnly = true;
    if (choice === 'declined') {
      // A full store can reject writes but still allow removal of an old grant.
      try {
        localStorage.removeItem(analyticsChoiceKey);
      } catch {
        /* Storage is unavailable. */
      }
    }
  }
  window.dispatchEvent(new Event(analyticsChoiceChange));
}

export function trackPublicEvent(name: PublicEvent): boolean {
  if (
    process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS !== '1' ||
    typeof window === 'undefined' ||
    getAnalyticsChoice() !== 'accepted' ||
    !allowedEvents.has(name)
  )
    return false;
  const target = window as AnalyticsWindow;
  if (!target.va) return false;
  target.va('event', { name });
  return true;
}

export function trackPublicAction(name: string | null): boolean {
  return name !== null && actionEvents.has(name)
    ? trackPublicEvent(name as PublicEvent)
    : false;
}

export function trackPublicAiReferral(): boolean {
  if (
    process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS !== '1' ||
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    getAnalyticsChoice() !== 'accepted' ||
    attributedDocuments.has(document)
  )
    return false;

  // Only measure the original document landing while still on that URL. If
  // consent is granted after client-side navigation or a reload, do not
  // assign the old referrer to a later page. No attribution survives reloads.
  const navigation = window.performance?.getEntriesByType?.('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  if (
    navigation?.type !== 'navigate' ||
    navigation.name !== window.location.href ||
    !sanitizeAnalyticsEvent(
      { type: 'event', url: navigation.name },
      window.location.origin,
    )
  )
    return false;

  const referrer = document.referrer;
  // The provider may independently include browser referrer metadata. Do not
  // add a referral event when the browser exposes a full referring URL: only
  // an absent or origin-only referrer is eligible for this measurement.
  if (referrer) {
    const source = parseWebUrl(referrer);
    if (
      !source ||
      (referrer !== source.origin && referrer !== `${source.origin}/`)
    )
      return false;
  }
  const event = identifyAiReferral(navigation.name, referrer);
  if (!event || !trackPublicEvent(event)) return false;
  attributedDocuments.add(document);
  return true;
}

// Only aggregate public page categories, never free-text, resource slugs,
// verification tokens, form values, URLs with queries or fragments.
export function sanitizeAnalyticsEvent(
  event: { url: string; type: string; name?: string; data?: unknown },
  origin: string,
) {
  try {
    const url = new URL(event.url, origin);
    if (url.origin !== origin || !['pageview', 'event'].includes(event.type))
      return null;
    const match = /^\/(en|fr|ar)(?:\/([^/]+)(?:\/.*)?|\/)?$/.exec(url.pathname);
    if (!match) return null;
    const [, locale, section] = match;
    const sections = new Set([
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
    if (section && !sections.has(section)) return null;
    // Strip every subroute, query and fragment; even an unknown slug is not emitted.
    const pathname = '/' + locale + (section ? '/' + section : '');
    const clean = { type: event.type, url: new URL(pathname, origin).href };
    if (event.type === 'event') {
      // The public beforeSend contract may supply only type and url;
      // the sending wrapper is the name allowlist in that case.
      if (event.name !== undefined) {
        if (!allowedEvents.has(event.name)) return null;
        return { ...clean, name: event.name };
      }
    }
    return clean;
  } catch {
    return null;
  }
}

export function installPublicAnalytics(target: AnalyticsWindow) {
  if (document.getElementById('luminol-analytics')) return;
  target.va ??= (...args) => {
    (target.vaq ??= []).push(args);
  };
  target.va(
    'beforeSend',
    (event: Parameters<typeof sanitizeAnalyticsEvent>[0]) =>
      getAnalyticsChoice() === 'accepted'
        ? sanitizeAnalyticsEvent(event, location.origin)
        : null,
  );
  const script = document.createElement('script');
  script.id = 'luminol-analytics';
  script.src = '/_vercel/insights/script.js';
  script.async = true;
  document.head.append(script);
}
