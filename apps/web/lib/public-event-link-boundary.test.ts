import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEventSchedule, getPublicEvents } from './public-events';
import { eventRegistrationHref } from './native-waitlist.server';

const event = {
  id: 'synthetic-link-fixture',
  title: {
    en: 'Synthetic event',
    fr: 'Événement synthétique',
    ar: 'فعالية تجريبية',
  },
  date: '2027-01-03',
  venue: 'blida',
};
const now = new Date('2027-01-01T10:00:00Z');
const rejected = [
  'https://synthetic-user:synthetic-secret@example.com/register',
  'https://example.com@other.example.com/register',
  'https://example.com/with space',
  'https://example.com/with\u0000control',
  'https://example.com/with\u202ebidi',
  'https:/example.com/register',
  'https://example.com\\register',
  'http://example.com/register',
  'javascript:alert(1)',
  'https://127.0.0.1/register',
  'https://[::1]/register',
  'https://workspace.local/register',
  'https://localhost/register',
  { unexpected: 'object' },
];
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
  vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
  vi.stubEnv('LUMINOL_NATIVE_WAITLIST_ENABLED', '0');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe('public event registration link boundary', () => {
  it.each(rejected)(
    'retains the published cancellation but omits an unsafe registration URL: %j',
    async (registerHref) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          Response.json({
            result: [{ ...event, scheduleStatus: 'cancelled', registerHref }],
          }),
        ),
      );
      const published = (await getPublicEvents()).find(
        ({ id }) => id === event.id,
      );
      expect(published).toBeDefined();
      expect(published?.registerHref).toBeUndefined();
      const schedule = await getEventSchedule(now);
      expect(schedule.updates.some(({ id }) => id === event.id)).toBe(true);
      expect(schedule.confirmed.some(({ id }) => id === event.id)).toBe(false);
    },
  );
  it('does not resurrect a static waitlist after a published cancellation with an invalid link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          result: [
            {
              ...event,
              id: 'short-term-therapies',
              scheduleStatus: 'cancelled',
              registerHref: 'http://example.com/invalid',
            },
          ],
        }),
      ),
    );
    const current = (await getPublicEvents()).find(
      ({ id }) => id === 'short-term-therapies',
    );
    expect(current?.scheduleStatus).toBe('cancelled');
    expect(current?.registerHref).toBeUndefined();
    expect(eventRegistrationHref('fr', current!)).toBeUndefined();
  });
  it('preserves structurally safe HTTPS links without fetching the destination', async () => {
    const registerHref =
      'https://registration.example.com/form?campaign=education#details';
    const fetch = vi.fn(async () =>
      Response.json({ result: [{ ...event, registerHref }] }),
    );
    vi.stubGlobal('fetch', fetch);
    const published = (await getPublicEvents()).find(
      ({ id }) => id === event.id,
    );
    expect(published?.registerHref).toBe(registerHref);
    for (const locale of ['en', 'fr', 'ar'] as const) {
      expect(eventRegistrationHref(locale, published!)).toBe(registerHref);
      expect(
        eventRegistrationHref(locale, {
          ...published!,
          scheduleStatus: 'cancelled',
        }),
      ).toBeUndefined();
      expect(
        eventRegistrationHref(locale, {
          ...published!,
          scheduleStatus: 'postponed',
        }),
      ).toBeUndefined();
      for (const bad of rejected.filter(
        (href): href is string => typeof href === 'string',
      )) {
        expect(
          eventRegistrationHref(locale, { ...published!, registerHref: bad }),
        ).toBeUndefined();
      }
    }
    expect(fetch).toHaveBeenCalledOnce();
  });
});
