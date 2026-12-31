import { z } from 'zod';

import {
  algeriaDay,
  hasEventEnded,
  luminolEvents,
  type LuminolEvent,
} from './events';
import { getSanityConfig, SANITY_PUBLIC_CONTENT_TAG } from './sanity';
import { getUpcomingWorkshops } from './workshop-plan';

const title = z.string().trim().min(3).max(160);
const eventSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(96),
  title: z.object({ en: title, fr: title, ar: title }),
  date: z.iso.date(),
  venue: z.enum(['blida', 'zoom']),
  startsAt: z.iso.datetime({ offset: true }).nullish(),
  endsAt: z.iso.datetime({ offset: true }).nullish(),
  scheduleStatus: z.enum(['scheduled', 'cancelled', 'postponed']).nullish(),
  registerHref: z.url({ protocol: /^https$/ }).nullish(),
  billing: z.enum(['paid', 'free']).nullish(),
});
export type PublishedEvent = Pick<
  LuminolEvent,
  | 'id'
  | 'title'
  | 'date'
  | 'secondDate'
  | 'endsAt'
  | 'status'
  | 'pageHref'
  | 'recording'
  | 'registerHref'
  | 'presenters'
> & {
  venue?: 'blida' | 'zoom';
  free?: boolean;
  startsAt?: string;
  scheduleStatus?: 'scheduled' | 'cancelled' | 'postponed';
  audience?: LuminolEvent['audience'];
};

async function getPublishedEvents(
  signal?: AbortSignal,
  strict = false,
): Promise<PublishedEvent[] | null> {
  if (signal?.aborted) return null;
  const config = getSanityConfig();
  if (!config) return null;
  const query =
    '*[_type == "academyEvent" && active == true && !(_id in path("drafts.**"))] | order(date asc) { "id": slug.current, title, date, venue, startsAt, endsAt, scheduleStatus, registerHref, billing }';
  const url = new URL(
    `https://${config.projectId}.api.sanity.io/v2024-01-01/data/query/${config.dataset}`,
  );
  url.searchParams.set('query', query);
  try {
    const response = await fetch(url, {
      // The assistant answers a current schedule question; a cached public
      // page snapshot may be older than a cancellation. Keep site caching.
      ...(strict
        ? { cache: 'no-store' as const }
        : { next: { revalidate: 60, tags: [SANITY_PUBLIC_CONTENT_TAG] } }),
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) return null;
    const payload = z
      .object({ result: z.array(z.unknown()) })
      .safeParse(await response.json());
    if (!payload.success) return null;
    const events = payload.data.result.flatMap((entry) => {
      const event = eventSchema.safeParse(entry);
      if (!event.success) return [];
      const {
        startsAt,
        endsAt,
        scheduleStatus,
        registerHref,
        billing,
        ...data
      } = event.data;
      if (
        (startsAt && algeriaDay.format(new Date(startsAt)) !== data.date) ||
        (endsAt &&
          Date.parse(endsAt) < Date.parse(`${data.date}T00:00:00+01:00`)) ||
        (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt))
      )
        return [];
      return [
        {
          ...data,
          ...(startsAt ? { startsAt } : {}),
          ...(endsAt ? { endsAt } : {}),
          ...(scheduleStatus ? { scheduleStatus } : {}),
          ...(registerHref ? { registerHref } : {}),
          ...(billing ? { free: billing === 'free' } : {}),
          presenters: [],
        },
      ];
    });
    // The assistant must not certify current availability if a malformed
    // published record could change the result (including a cancellation).
    return strict &&
      (events.length !== payload.data.result.length ||
        new Set(events.map(({ id }) => id)).size !== events.length)
      ? null
      : events;
  } catch {
    return null;
  }
}

function endTime(event: PublishedEvent) {
  return Date.parse(
    event.endsAt ?? `${event.secondDate ?? event.date}T23:59:59.999+01:00`,
  );
}

export async function getPublicEvents() {
  return mergePublishedEvents((await getPublishedEvents()) ?? []);
}

function mergePublishedEvents(published: readonly PublishedEvent[]) {
  const events = new Map<string, PublishedEvent>(
    luminolEvents.map((event) => [event.id, event]),
  );
  for (const event of published) {
    const existing = events.get(event.id);
    events.set(event.id, {
      ...event,
      ...(event.free === undefined && existing?.free !== undefined
        ? { free: existing.free }
        : {}),
      presenters: existing?.presenters ?? event.presenters,
      ...(existing?.audience ? { audience: existing.audience } : {}),
      ...(existing?.pageHref ? { pageHref: existing.pageHref } : {}),
      ...(existing?.recording ? { recording: true } : {}),
    });
  }
  return [...events.values()];
}

export async function getEventSchedule(now = new Date()) {
  return selectEventSchedule(await getPublicEvents(), now);
}

// Unlike the public site's static fallback, the assistant can distinguish an
// unavailable CMS from an empty verified schedule and avoids stale claims.
export async function getVerifiedEventSchedule(now: Date, signal: AbortSignal) {
  const published = await getPublishedEvents(signal, true);
  if (published === null || signal.aborted) return null;
  return selectEventSchedule(mergePublishedEvents(published), now);
}

export function isEventScheduled(event: PublishedEvent) {
  return (
    event.scheduleStatus !== 'cancelled' && event.scheduleStatus !== 'postponed'
  );
}

export function selectEventSchedule(
  events: readonly PublishedEvent[],
  now: Date,
) {
  const today = algeriaDay.format(now);
  const updates = events
    .filter((event) => !isEventScheduled(event))
    .sort((a, b) => endTime(b) - endTime(a));
  const scheduled = events.filter(isEventScheduled);
  const recent = scheduled
    .filter((event) => hasEventEnded(event, now))
    .sort((a, b) => endTime(b) - endTime(a));
  const confirmed = scheduled
    .filter((event) => event.date && !hasEventEnded(event, now))
    .map((event) => ({
      ...event,
      nextDate: event.date! < today ? (event.secondDate ?? today) : event.date!,
    }))
    .sort(
      (a, b) =>
        a.nextDate.localeCompare(b.nextDate) ||
        (a.startsAt ? Date.parse(a.startsAt) : Infinity) -
          (b.startsAt ? Date.parse(b.startsAt) : Infinity) ||
        a.id.localeCompare(b.id),
    );
  const proposed = getUpcomingWorkshops(now)[0];
  const nextConfirmed = confirmed[0];
  const next =
    nextConfirmed && (!proposed || nextConfirmed.nextDate <= proposed.date)
      ? {
          date: nextConfirmed.nextDate,
          title: nextConfirmed.title,
          venue: nextConfirmed.venue ?? 'zoom',
          id: nextConfirmed.id,
          startsAt: nextConfirmed.startsAt,
        }
      : proposed
        ? {
            date: proposed.date,
            title: proposed.title,
            venue: proposed.venue,
            id: null,
            startsAt: undefined,
          }
        : null;
  const daysUntil = next
    ? (Date.parse(next.date) - Date.parse(today)) / 86_400_000
    : null;
  return { recent, confirmed, updates, next, daysUntil };
}
