import type { Locale } from '@luminol/localization';

export type CalendarMonth = { year: number; month: number };
const zone = 'Africa/Algiers';
export const calendarLocale = {
  en: 'en-GB',
  fr: 'fr-FR',
  ar: 'ar-DZ',
} as const;
export function calendarDayKey(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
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
