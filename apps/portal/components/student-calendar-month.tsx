'use client';
import { useState } from 'react';
import {
  type Locale,
  formatLocalizedDate,
  formatLocalizedNumber,
} from '@luminol/localization';
import {
  calendarDayKey,
  calendarLocale,
  calendarMonthDays,
  monthAt,
  monthTitle,
  moveCalendarMonth,
} from '../lib/student-calendar';

export type StudentCalendarEvent = {
  id: string;
  title: string;
  startsAt: string;
  timeZone: string;
};
const labels = {
  en: {
    calendar: 'Calendar',
    previous: 'Previous month',
    next: 'Next month',
    today: 'Today',
    empty: 'No sessions on this date.',
    sessions: 'Sessions',
    zone: 'Algeria time',
  },
  fr: {
    calendar: 'Calendrier',
    previous: 'Mois précédent',
    next: 'Mois suivant',
    today: 'Aujourd’hui',
    empty: 'Aucune séance à cette date.',
    sessions: 'Séances',
    zone: 'Heure d’Algérie',
  },
  ar: {
    calendar: 'التقويم',
    previous: 'الشهر السابق',
    next: 'الشهر التالي',
    today: 'اليوم',
    empty: 'لا توجد حصص في هذا اليوم.',
    sessions: 'الحصص',
    zone: 'توقيت الجزائر',
  },
} as const;
export function StudentCalendarMonth({
  locale,
  events,
  now,
  compact = false,
}: {
  locale: Locale;
  events: readonly StudentCalendarEvent[];
  now: string;
  compact?: boolean;
}) {
  const t = labels[locale];
  const today = calendarDayKey(new Date(now));
  const [month, setMonth] = useState(() => monthAt(new Date(now)));
  const [selected, setSelected] = useState(today);
  const days = calendarMonthDays(month);
  const selectedEvents = events.filter(
    (e) => calendarDayKey(new Date(e.startsAt)) === selected,
  );
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(calendarLocale[locale], {
      weekday: 'short',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, 0, 5 + i))),
  );
  const update = (amount: number) => {
    const next = moveCalendarMonth(month, amount);
    setMonth(next);
    setSelected(`${next.year}-${String(next.month).padStart(2, '0')}-01`);
  };
  return (
    <section
      className={`month-calendar ${compact ? 'month-calendar-compact' : ''}`}
      aria-label={t.calendar}
    >
      <div className="month-calendar-head">
        <button
          type="button"
          onClick={() => update(-1)}
          aria-label={t.previous}
        >
          {locale === 'ar' ? '›' : '‹'}
        </button>
        <strong aria-live="polite">{monthTitle(month, locale)}</strong>
        <button type="button" onClick={() => update(1)} aria-label={t.next}>
          {locale === 'ar' ? '‹' : '›'}
        </button>
      </div>
      <div className="month-calendar-grid">
        {weekdays.map((day, i) => (
          <span className="month-weekday" key={i}>
            {day}
          </span>
        ))}
        {days.map((day) => {
          const count = events.filter(
            (e) => calendarDayKey(new Date(e.startsAt)) === day.key,
          ).length;
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => {
                setSelected(day.key);
                if (!day.current) setMonth(monthAt(day.date));
              }}
              aria-label={`${new Intl.DateTimeFormat(calendarLocale[locale], { dateStyle: 'full', timeZone: 'UTC' }).format(day.date)}${count ? `, ${count} ${t.sessions}` : ''}`}
              aria-pressed={selected === day.key}
              aria-current={day.key === today ? 'date' : undefined}
              className={`${day.current ? '' : 'month-other'} ${count ? 'month-has-event' : ''}`}
            >
              <span>
                {formatLocalizedNumber(day.date.getUTCDate(), locale)}
              </span>
              {count > 0 && <i aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <div className="month-calendar-footer">
        <button
          type="button"
          onClick={() => {
            setSelected(today);
            setMonth(monthAt(new Date(now)));
          }}
        >
          {t.today}
        </button>
        <small>{t.zone}</small>
      </div>
      {!compact && (
        <div className="month-selected" aria-live="polite">
          {selectedEvents.length ? (
            selectedEvents.map((event) => (
              <article key={event.id}>
                <strong>{event.title}</strong>
                <time dateTime={event.startsAt}>
                  {formatLocalizedDate(new Date(event.startsAt), locale, {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Africa/Algiers',
                  })}
                </time>
              </article>
            ))
          ) : (
            <p>{t.empty}</p>
          )}
        </div>
      )}
    </section>
  );
}
