import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { formatLocalizedDate } from '@luminol/localization';
import { StudentSidePanel } from './student-side-panel';
import type { LearnerSessionScheduleItem } from '../lib/learner-session-schedule';
import {
  ACADEMY_CALENDAR_TIME_ZONE,
  calendarDayKey,
} from '../lib/student-calendar';
const startsAt = new Date('2026-12-31T23:10:00Z');
const sessions: LearnerSessionScheduleItem[] = [
  {
    id: 'fixture',
    title: 'Synthetic session',
    status: 'SCHEDULED',
    startsAt,
    endsAt: new Date('2027-01-01T00:10:00Z'),
    timeZone: 'America/New_York',
    cohort: { id: 'cohort', name: 'Group' },
    course: { id: 'course', title: 'Programme' },
    attendanceStatus: null,
    attendanceRecordedAt: null,
  },
];
describe('compact calendar and upcoming session time', () => {
  it.each([
    ['en', 'Algeria time'],
    ['fr', 'Heure d’Algérie'],
    ['ar', 'توقيت الجزائر'],
  ] as const)(
    'uses the academy date and named timezone consistently (%s)',
    (locale, label) => {
      const html = renderToStaticMarkup(
        <StudentSidePanel
          locale={locale}
          sessions={sessions}
          now={new Date('2027-01-01T00:00:00Z')}
        />,
      );
      const options = {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      } as const;
      const expected = formatLocalizedDate(startsAt, locale, {
        ...options,
        timeZone: ACADEMY_CALENDAR_TIME_ZONE,
      });
      const wrong = formatLocalizedDate(startsAt, locale, {
        ...options,
        timeZone: 'America/New_York',
      });
      expect(calendarDayKey(startsAt)).toBe('2027-01-01');
      expect(expected).not.toBe(wrong);
      expect(html).toContain(label);
      expect(html).toContain(expected);
      expect(html).not.toContain(wrong);
    },
  );
});
