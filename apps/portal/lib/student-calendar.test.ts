import { describe, it, expect } from 'vitest';
import {
  calendarDayKey,
  calendarMonthDays,
  calendarWeekDays,
  groupCalendarEvents,
  moveCalendarWeek,
  weekTitle,
  monthAt,
  moveCalendarMonth,
} from './student-calendar';
describe('student calendar', () => {
  it('handles month boundaries and leap years', () => {
    expect(moveCalendarMonth({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    });
    expect(
      calendarMonthDays({ year: 2028, month: 2 }).filter((x) => x.current),
    ).toHaveLength(29);
    expect(
      calendarMonthDays({ year: 2026, month: 2 }).filter((x) => x.current),
    ).toHaveLength(28);
  });
  it('uses the academy timezone for event dates', () => {
    const date = new Date('2026-12-31T23:10:00Z');
    expect(calendarDayKey(date)).toBe('2027-01-01');
    expect(monthAt(date)).toEqual({ year: 2027, month: 1 });
  });
  it('uses Monday-first seven-day calendar grid', () => {
    const days = calendarMonthDays({ year: 2026, month: 12 });
    expect(days[0]!.date.getUTCDay()).toBe(1);
    expect(days.length % 7).toBe(0);
    expect(days.filter((x) => x.current)).toHaveLength(31);
  });
});

it('keeps seven Monday-first dates across month and year boundaries', () => {
  const week = calendarWeekDays('2027-01-01');
  expect(week.map((day) => day.key)).toEqual([
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ]);
  expect(moveCalendarWeek('2027-01-01', 1)).toBe('2027-01-08');
  expect(moveCalendarWeek('2027-01-01', -1)).toBe('2026-12-25');
  for (const locale of ['en', 'fr', 'ar'] as const)
    expect(weekTitle('2027-01-01', locale)).toBeTruthy();
});

it('groups and sorts sessions by Algeria dates without mutating input', () => {
  const events = [
    { id: 'later', startsAt: '2027-01-01T10:00:00Z' },
    { id: 'earlier', startsAt: '2026-12-31T23:10:00Z' },
    { id: 'previous', startsAt: '2026-12-31T22:59:00Z' },
  ];
  const grouped = groupCalendarEvents(events);
  expect(grouped.get('2027-01-01')?.map((e) => e.id)).toEqual([
    'earlier',
    'later',
  ]);
  expect(grouped.get('2026-12-31')?.map((e) => e.id)).toEqual(['previous']);
  expect(events[0]!.id).toBe('later');
});
