import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './[id]/calendar/route';

const title = {
  en: 'Synthetic event',
  fr: 'Événement fictif',
  ar: 'فعالية تجريبية',
};
const fixture = {
  id: 'synthetic-current-event',
  date: '2026-11-28',
  title,
  venue: 'blida',
  startsAt: '2026-11-28T10:00:00+01:00',
  endsAt: '2026-11-28T14:00:00+01:00',
} as const;
const staticId = 'adhd-family-2026-11-20';

function setup() {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-18T12:00:00Z'));
  vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
  vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
}
function download(id: string = fixture.id, lang = 'en', signal?: AbortSignal) {
  return GET(
    new Request(`https://example.test/api/events/${id}/calendar?lang=${lang}`, {
      signal: signal ?? null,
    }),
    { params: Promise.resolve({ id }) },
  );
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('event calendar freshness', () => {
  it('does not download an outdated scheduled copy when the authoritative event is cancelled', async () => {
    setup();
    const fetch = vi.fn(async (_url: URL, init?: RequestInit) =>
      Response.json({
        result: [
          {
            ...fixture,
            ...(init?.cache === 'no-store'
              ? { scheduleStatus: 'cancelled' }
              : {}),
          },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const response = await download();
    expect(response.status).toBe(410);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ cache: 'no-store' });
    expect(response.headers.get('content-type') ?? '').not.toContain(
      'text/calendar',
    );
  });

  it.each(['en', 'fr', 'ar'])(
    'fails closed on an unavailable configured CMS rather than using static dates (%s)',
    async (lang) => {
      setup();
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(null, { status: 503 })),
      );
      const response = await download(staticId, lang);
      expect(response.status).toBe(503);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('retry-after')).toBe('30');
      expect(response.headers.get('content-type') ?? '').not.toContain(
        'text/calendar',
      );
    },
  );

  it('does not treat inconsistent duplicate records as a current confirmed event', async () => {
    setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          result: [{ ...fixture, scheduleStatus: 'cancelled' }, fixture],
        }),
      ),
    );
    expect((await download()).status).toBe(503);
  });

  it('returns a retryable response without fetching when the request is aborted', async () => {
    setup();
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    controller.abort();
    expect((await download(fixture.id, 'en', controller.signal)).status).toBe(
      503,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('retains the source schedule for a project with no configured CMS', async () => {
    setup();
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', '');
    vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', '');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect((await download(staticId)).status).toBe(200);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('preserves verified live dates and does not cache the calendar file', async () => {
    setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ result: [fixture] })),
    );
    const response = await download(fixture.id, 'fr');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toContain('DTSTART:20261128T090000Z');
  });
});
