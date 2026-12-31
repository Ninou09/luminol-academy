import { afterEach, describe, expect, it, vi } from 'vitest';
import { getEventSchedule, selectEventSchedule } from './public-events';
import { GET } from '../app/api/events/[id]/calendar/route';
import { serializeICalendar } from './icalendar';

const title = {
  en: 'Clinical workshop',
  fr: 'Atelier clinique',
  ar: 'ورشة عيادية',
};
const event = { id: 'new-clinical-workshop', title, presenters: [] };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('the home event schedule', () => {
  it('moves a completed event into the archive at its stated end time', () => {
    const confirmed = {
      ...event,
      date: '2026-11-28',
      endsAt: '2026-11-28T14:00:00+01:00',
    };
    const before = selectEventSchedule(
      [confirmed],
      new Date('2026-11-28T12:59:00Z'),
    );
    expect(before.next?.id).toBe(event.id);
    expect(before.daysUntil).toBe(0);
    const after = selectEventSchedule(
      [confirmed],
      new Date('2026-11-28T13:00:00Z'),
    );
    expect(after.next?.id).not.toBe(event.id);
    expect(after.recent[0]?.id).toBe(event.id);
  });

  it('keeps undated courses out of the calendar and uses the next session date', () => {
    const multi = { ...event, date: '2026-11-28', secondDate: '2026-11-30' };
    const undated = { ...event, id: 'course', date: null };
    const before = selectEventSchedule(
      [multi, undated],
      new Date('2026-11-27T22:00:00Z'),
    );
    expect(before.confirmed.map((item) => item.nextDate)).toEqual([
      '2026-11-28',
    ]);
    const during = selectEventSchedule(
      [multi, undated],
      new Date('2026-11-28T23:00:00Z'),
    );
    expect(during.confirmed.map((item) => item.nextDate)).toEqual([
      '2026-11-30',
    ]);
  });

  it('includes new published CMS events and ignores invalid records', async () => {
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
    vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        result: [
          { id: event.id, date: '2026-11-28', title, venue: 'blida' },
          { id: 'invalid', date: '2026-11-99', title, venue: 'blida' },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const schedule = await getEventSchedule(new Date('2026-11-27T18:00:00Z'));
    expect(schedule.next).toMatchObject({ id: event.id, venue: 'blida' });
    expect(schedule.confirmed.some((item) => item.id === 'invalid')).toBe(
      false,
    );
    expect(
      (fetch.mock.calls[0]?.[0] as URL).searchParams.get('query'),
    ).toContain('active == true');
  });
});

describe('published schedule and calendar consistency', () => {
  const confirmed = {
    ...event,
    date: '2026-11-28',
    venue: 'blida',
    startsAt: '2026-11-28T10:00:00+01:00',
    endsAt: '2026-11-28T14:00:00+01:00',
  } as const;

  it('keeps cancellations and postponements visible without offering them as entries to book', () => {
    const schedule = selectEventSchedule(
      [
        { ...confirmed, id: 'cancelled-event', scheduleStatus: 'cancelled' },
        { ...confirmed, id: 'postponed-event', scheduleStatus: 'postponed' },
      ],
      new Date('2026-11-27T12:00:00Z'),
    );
    expect(schedule.confirmed).toHaveLength(0);
    expect(schedule.recent).toHaveLength(0);
    expect(schedule.updates.map(({ id }) => id)).toEqual([
      'cancelled-event',
      'postponed-event',
    ]);
  });

  it('uses the same CMS time and venue for calendar downloads and stops offering completed events', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T12:00:00Z'));
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
    vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
    const fetch = vi.fn(async () => Response.json({ result: [confirmed] }));
    vi.stubGlobal('fetch', fetch);
    const args = () =>
      [
        new Request(
          'https://example.com/api/events/new-clinical-workshop/calendar?lang=fr',
        ),
        { params: Promise.resolve({ id: event.id }) },
      ] as const;
    const response = await GET(...args());
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const ics = await response.text();
    expect(ics).toContain('DTSTART:20261128T090000Z');
    expect(ics).toContain('DTEND:20261128T130000Z');
    expect(ics).toContain('LOCATION:Blida');
    vi.setSystemTime(new Date('2026-11-28T13:00:00Z'));
    expect((await GET(...args())).status).toBe(410);
  });
});

describe('calendar downloads for long multilingual event titles', () => {
  const longId = `calendar-${'long-event-'.repeat(7)}fixture`;
  const translatedTitles = {
    en:
      'Practical training, learning and professional development; '.repeat(2) +
      'with \\ examples\nDay two',
    fr:
      'Formation pratique, compétences et développement professionnel; '.repeat(
        2,
      ) + 'avec \\ exemples\nDeuxième jour',
    ar:
      'التدريب العملي، مهارات التعلّم والتطوير المهني؛ '.repeat(2) +
      'مع \\ أمثلة\nاليوم الثاني',
  };
  const expectedSummary = {
    en:
      'Practical training\\, learning and professional development\\; '.repeat(
        2,
      ) + 'with \\\\ examples\\nDay two',
    fr:
      'Formation pratique\\, compétences et développement professionnel\\; '.repeat(
        2,
      ) + 'avec \\\\ exemples\\nDeuxième jour',
    ar:
      'التدريب العملي، مهارات التعلّم والتطوير المهني؛ '.repeat(2) +
      'مع \\\\ أمثلة\\nاليوم الثاني',
  };
  it.each(['en', 'fr', 'ar'] as const)(
    'folds UTF-8 content at valid byte boundaries without altering %s text or all-day dates',
    async (locale) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-11-27T12:00:00Z'));
      vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
      vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
      const fixture = {
        ...event,
        id: longId,
        title: translatedTitles,
        date: '2026-11-28',
        venue: 'blida',
      };
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({ result: [fixture] })),
      );
      const response = await GET(
        new Request(
          `https://example.com/api/events/${longId}/calendar?lang=${locale}`,
        ),
        { params: Promise.resolve({ id: longId }) },
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe(
        'text/calendar; charset=utf-8',
      );
      expect(response.headers.get('Content-Disposition')).toBe(
        `attachment; filename="luminol-${longId}.ics"`,
      );
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      const payload = new TextDecoder('utf-8', { fatal: true }).decode(
        await response.arrayBuffer(),
      );
      const lines = payload.split('\r\n');
      expect(lines.at(-1)).toBe('');
      expect(lines.some((line) => line.startsWith(' '))).toBe(true);
      for (const line of lines) {
        expect(line).not.toMatch(/[\r\n\uFFFD]/);
        expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
      }
      const unfolded = payload.replace(/\r\n[ \t]/g, '');
      expect(unfolded).toContain(`UID:${longId}@luminol-academy\r\n`);
      expect(unfolded).toContain(
        `SUMMARY:Luminol · ${expectedSummary[locale]}\r\n`,
      );
      expect(unfolded).toContain('DTSTART;VALUE=DATE:20261128\r\n');
      expect(unfolded).toContain('DTEND;VALUE=DATE:20261129\r\n');
      expect(unfolded.match(/^BEGIN:VEVENT$/gm)).toHaveLength(1);
      expect(unfolded).toContain('DESCRIPTION:');
    },
  );
  it.each(['cancelled', 'postponed'] as const)(
    'still refuses a %s event download',
    async (scheduleStatus) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-11-27T12:00:00Z'));
      vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'eventfixture');
      vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          Response.json({
            result: [
              {
                ...event,
                id: longId,
                title: translatedTitles,
                date: '2026-11-28',
                venue: 'blida',
                scheduleStatus,
              },
            ],
          }),
        ),
      );
      const response = await GET(
        new Request(
          `https://example.com/api/events/${longId}/calendar?lang=ar`,
        ),
        { params: Promise.resolve({ id: longId }) },
      );
      expect(response.status).toBe(410);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(await response.text()).toBe('');
    },
  );
});

describe('iCalendar folding boundaries', () => {
  it('does not fold an exactly 75-octet line or split a supplementary Unicode character', () => {
    const exact = 'SUMMARY:' + 'a'.repeat(67);
    expect(new TextEncoder().encode(exact)).toHaveLength(75);
    expect(serializeICalendar([exact])).toBe(`${exact}\r\n`);
    const prefix = 'SUMMARY:' + 'a'.repeat(65);
    const line = `${prefix}📚é`;
    expect(serializeICalendar([line])).toBe(`${prefix}\r\n 📚é\r\n`);
  });
});
