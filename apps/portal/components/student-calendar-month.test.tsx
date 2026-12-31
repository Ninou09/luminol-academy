// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudentCalendarMonth } from './student-calendar-month';
import { calendarLocale } from '../lib/student-calendar';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

const events = [
  {
    id: 'later',
    title: 'Synthetic later lesson',
    startsAt: '2027-01-03T08:00:00Z',
    timeZone: 'Africa/Algiers',
  },
  {
    id: 'midnight',
    title: 'Synthetic midnight lesson',
    startsAt: '2027-01-01T23:10:00Z',
    timeZone: 'America/New_York',
  },
];

describe('compact student calendar interaction', () => {
  it.each([
    ['en', 'No sessions on this date.'],
    ['fr', 'Aucune séance à cette date.'],
    ['ar', 'لا توجد حصص في هذا اليوم.'],
  ] as const)('shows selected day details in %s', async (locale, empty) => {
    await act(() =>
      root.render(
        <StudentCalendarMonth
          locale={locale}
          compact
          now="2027-01-01T12:00:00Z"
          events={events}
        />,
      ),
    );
    const details = () => container.querySelector('.month-selected');
    const selectDate = async (date: string) => {
      const label = new Intl.DateTimeFormat(calendarLocale[locale], {
        dateStyle: 'full',
        timeZone: 'UTC',
      }).format(new Date(`${date}T00:00:00Z`));
      const button = Array.from(container.querySelectorAll('button')).find(
        (candidate) => candidate.getAttribute('aria-label')?.startsWith(label),
      );
      expect(button).toBeDefined();
      await act(() => button!.click());
      expect(button?.getAttribute('aria-pressed')).toBe('true');
    };
    await selectDate('2027-01-02');
    expect(details()?.textContent).toContain('Synthetic midnight lesson');
    expect(details()?.textContent).not.toContain('Synthetic later lesson');
    expect(details()?.getAttribute('aria-live')).toBe('polite');
    await selectDate('2027-01-03');
    expect(details()?.textContent).toContain('Synthetic later lesson');
    expect(details()?.textContent).not.toContain('Synthetic midnight lesson');
    await selectDate('2027-01-04');
    expect(details()?.textContent).toContain(empty);
    expect(details()?.querySelector('article')).toBeNull();
  });
});

describe('live academy calendar date in an open tab', () => {
  it.each([
    ['en', 'Today'],
    ['fr', 'Aujourd’hui'],
    ['ar', 'اليوم'],
  ] as const)(
    'updates the Algeria day without moving the selected date, then Today selects it (%s)',
    async (locale, todayLabel) => {
      vi.useFakeTimers();
      const seed = '2027-01-05T22:59:30Z';
      vi.setSystemTime(new Date(seed));
      // In Algeria the local date changes at 23:00 UTC, not midnight UTC.
      await act(() =>
        root.render(
          <StudentCalendarMonth locale={locale} now={seed} events={[]} />,
        ),
      );
      const dateButton = (day: string) => {
        const label = new Intl.DateTimeFormat(calendarLocale[locale], {
          dateStyle: 'full',
          timeZone: 'UTC',
        }).format(new Date(`${day}T00:00:00Z`));
        return Array.from(container.querySelectorAll('button')).find((b) =>
          b.getAttribute('aria-label')?.startsWith(label),
        );
      };
      const old = dateButton('2027-01-05');
      const next = dateButton('2027-01-06');
      expect(old?.getAttribute('aria-current')).toBe('date');
      expect(old?.getAttribute('aria-pressed')).toBe('true');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000);
      });
      expect(next?.getAttribute('aria-current')).toBe('date');
      expect(old?.hasAttribute('aria-current')).toBe(false);
      expect(old?.getAttribute('aria-pressed')).toBe('true');
      const today = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === todayLabel,
      );
      expect(today).toBeDefined();
      await act(() => today!.click());
      expect(next?.getAttribute('aria-pressed')).toBe('true');
    },
  );

  it('returning to the tab and pressing Today crosses the month boundary', async () => {
    vi.useFakeTimers();
    const seed = '2027-01-31T22:59:30Z';
    vi.setSystemTime(new Date(seed));
    await act(() =>
      root.render(
        <StudentCalendarMonth locale="en" now={seed} events={[]} compact />,
      ),
    );
    expect(
      container.querySelector('.month-calendar-head strong')?.textContent,
    ).toContain('January');
    // Suspended/background tabs need a refresh even when the interval was not run.
    vi.setSystemTime(new Date('2027-01-31T23:10:00Z'));
    await act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const today = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Today',
    );
    await act(() => today!.click());
    expect(
      container.querySelector('.month-calendar-head strong')?.textContent,
    ).toContain('February');
    const current = container.querySelector('button[aria-current="date"]');
    expect(current?.getAttribute('aria-label')).toContain('1 February 2027');
    expect(current?.getAttribute('aria-pressed')).toBe('true');
  });
});
