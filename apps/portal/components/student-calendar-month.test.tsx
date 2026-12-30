// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
