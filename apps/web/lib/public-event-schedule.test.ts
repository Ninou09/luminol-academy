import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicEvents, getVerifiedEventSchedule } from './public-events';
import {
  eventScheduleAnswer,
  isEventScheduleQuestion,
} from './assistant-event-schedule';
const now = new Date('2027-01-01T10:00:00Z');
const title = {
  en: 'Synthetic published workshop',
  fr: 'Atelier public synthétique',
  ar: 'ورشة منشورة تجريبية',
};
const event = {
  id: 'synthetic-confirmed',
  date: '2027-01-03',
  venue: 'blida',
  startsAt: '2027-01-03T10:30:00+01:00',
  endsAt: '2027-01-03T12:30:00+01:00',
  title,
};
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
  vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe('verified schedule for assistant', () => {
  it('uses only published scheduled records with current dates and forwards the abort signal', async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        result: [
          event,
          {
            ...event,
            id: 'synthetic-cancelled',
            scheduleStatus: 'cancelled',
            title: { en: 'Cancelled synthetic', fr: 'Annulé', ar: 'ملغى' },
          },
          {
            ...event,
            id: 'synthetic-postponed',
            scheduleStatus: 'postponed',
            title: { en: 'Postponed synthetic', fr: 'Reporté', ar: 'مؤجل' },
          },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    const schedule = await getVerifiedEventSchedule(now, signal);
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({ signal }),
    );
    const ids = schedule?.confirmed.map((e) => e.id);
    expect(ids).toContain(event.id);
    expect(ids).not.toContain('synthetic-cancelled');
    expect(ids).not.toContain('synthetic-postponed');
    const answer = eventScheduleAnswer(schedule, 'en');
    expect(answer).toContain(title.en);
    expect(answer).toContain('10:30');
    expect(answer).toContain('Blida');
    expect(answer).not.toContain('Cancelled synthetic');
    expect(answer).not.toContain('Postponed synthetic');
  });
  it.each(['outage', 'invalid', 'malformed'] as const)(
    'does not present a stale or partially verified schedule on %s',
    async (kind) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          kind === 'outage'
            ? new Response(null, { status: 503 })
            : kind === 'invalid'
              ? Response.json({ unrelated: true })
              : Response.json({
                  result: [
                    event,
                    { ...event, id: 'invalid', date: 'not-a-date' },
                  ],
                }),
        ),
      );
      expect(
        await getVerifiedEventSchedule(now, new AbortController().signal),
      ).toBeNull();
      // Existing public pages retain their established static fallback/filtering.
      expect(Array.isArray(await getPublicEvents())).toBe(true);
    },
  );
  it('does not reuse the public page cache to verify a live event schedule', async () => {
    const fetch = vi.fn(async (_url: URL, init: RequestInit) => {
      // The public cache still contains a scheduled event, but a fresh CMS
      // read has an authoritative cancellation. No live CMS requests.
      const current =
        init.cache === 'no-store'
          ? { ...event, scheduleStatus: 'cancelled' }
          : event;
      return Response.json({ result: [current] });
    });
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    const schedule = await getVerifiedEventSchedule(now, signal);
    const options = fetch.mock.calls[0]?.[1];
    expect(options).toMatchObject({ cache: 'no-store', signal });
    expect(options).not.toHaveProperty('next');
    expect(schedule?.confirmed).toHaveLength(0);
    expect(schedule?.updates.map(({ id }) => id)).toContain(event.id);
    expect(eventScheduleAnswer(schedule, 'en')).not.toContain(title.en);
  });
  it('refuses to certify two records with the same public event slug', async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        result: [
          event,
          {
            ...event,
            date: '2027-01-04',
            startsAt: '2027-01-04T10:30:00+01:00',
            endsAt: '2027-01-04T12:30:00+01:00',
          },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const schedule = await getVerifiedEventSchedule(
      now,
      new AbortController().signal,
    );
    expect(schedule).toBeNull();
    expect(eventScheduleAnswer(schedule, 'fr')).not.toContain(title.fr);
  });
  it('distinguishes an empty verified schedule from a CMS failure', async () => {
    const fetch = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>(
      async () => Response.json({ result: [] }),
    );
    vi.stubGlobal('fetch', fetch);
    const schedule = await getVerifiedEventSchedule(
      now,
      new AbortController().signal,
    );
    expect(schedule).not.toBeNull();
    expect(schedule?.confirmed).toHaveLength(0);
    for (const [locale, text] of [
      ['en', 'No confirmed upcoming event'],
      ['fr', 'Aucun événement à venir confirmé'],
      ['ar', 'لا توجد فعاليات قادمة مؤكدة'],
    ] as const) {
      expect(eventScheduleAnswer(schedule, locale)).toContain(text);
    }
    await getPublicEvents();
    expect(fetch.mock.calls[1]?.[1]).toMatchObject({
      next: { revalidate: 60 },
    });
  });
  it('does not call CMS after request cancellation', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    controller.abort();
    expect(await getVerifiedEventSchedule(now, controller.signal)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
  it('recognises only complete schedule questions, not mixed or unrelated questions', () => {
    for (const text of [
      'What events are coming up?',
      'Quand aura lieu le prochain atelier ?',
      'ما هي الورشة القادمة؟',
    ])
      expect(isEventScheduleQuestion(text)).toBe(true);
    for (const text of [
      'What is the next workshop? Diagnose my child.',
      'What is the workshop price?',
      'explain event loops',
    ])
      expect(isEventScheduleQuestion(text)).toBe(false);
  });
});
