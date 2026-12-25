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
export type PublicEvent = (typeof publicEvents)[keyof typeof publicEvents];
const allowedEvents = new Set<string>(Object.values(publicEvents));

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
  return name !== null && allowedEvents.has(name)
    ? trackPublicEvent(name as PublicEvent)
    : false;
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
    const match = /^\/(en|fr|ar)(?:\/([a-z-]+))?(?:\/.*)?$/.exec(url.pathname);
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
