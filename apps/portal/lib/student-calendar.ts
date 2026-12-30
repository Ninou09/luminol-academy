import type { Locale } from '@luminol/localization';

export type CalendarMonth = { year: number; month: number };
export const ACADEMY_CALENDAR_TIME_ZONE = 'Africa/Algiers';
export const calendarLocale = {
  en: 'en-GB',
  fr: 'fr-FR',
  ar: 'ar-DZ',
} as const;
export function calendarDayKey(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ACADEMY_CALENDAR_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function monthAt(date: Date): CalendarMonth {
  const [year, month] = calendarDayKey(date).split('-').map(Number);
  return { year: year!, month: month! };
}
export function moveCalendarMonth(
  month: CalendarMonth,
  amount: number,
): CalendarMonth {
  const date = new Date(Date.UTC(month.year, month.month - 1 + amount, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}
export function calendarMonthDays(month: CalendarMonth) {
  const first = new Date(Date.UTC(month.year, month.month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
    const date = new Date(
      Date.UTC(month.year, month.month - 1, i - offset + 1),
    );
    return {
      date,
      key: date.toISOString().slice(0, 10),
      current: date.getUTCMonth() + 1 === month.month,
    };
  });
}
export function monthTitle(month: CalendarMonth, locale: Locale) {
  return new Intl.DateTimeFormat(calendarLocale[locale], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(month.year, month.month - 1, 1)));
}

/** A Monday-first week of academy calendar dates, independent of browser timezone. */
export function calendarWeekDays(dayKey: string) {
  const date = new Date(`${dayKey}T00:00:00Z`);
  const offset = (date.getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setUTCDate(date.getUTCDate() - offset + index);
    return { date: day, key: day.toISOString().slice(0, 10), current: true };
  });
}

export function moveCalendarWeek(dayKey: string, amount: number) {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 7 * amount);
  return date.toISOString().slice(0, 10);
}

export function weekTitle(dayKey: string, locale: Locale) {
  const days = calendarWeekDays(dayKey);
  return new Intl.DateTimeFormat(calendarLocale[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatRange(days[0]!.date, days[6]!.date);
}

export function groupCalendarEvents<T extends { startsAt: string }>(
  events: readonly T[],
) {
  const grouped = new Map<string, T[]>();
  for (const event of events) {
    const key = calendarDayKey(new Date(event.startsAt));
    const existing = grouped.get(key) ?? [];
    existing.push(event);
    grouped.set(key, existing);
  }
  for (const dayEvents of grouped.values()) {
    dayEvents.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }
  return grouped;
}
