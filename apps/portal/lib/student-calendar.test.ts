import { describe, it, expect } from 'vitest';
import {
  calendarDayKey,
  calendarMonthDays,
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
