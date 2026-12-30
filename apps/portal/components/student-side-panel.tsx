import {
  formatLocalizedDate,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import type { LearnerSessionScheduleItem } from '../lib/learner-session-schedule';
import { ACADEMY_CALENDAR_TIME_ZONE } from '../lib/student-calendar';
import { StudentCalendarMonth } from './student-calendar-month';

const copy = {
  en: {
    today: 'Study desk',
    next: 'Upcoming sessions',
    zone: 'Algeria time',
    noSessions: 'No sessions scheduled yet.',
    calendar: 'Open calendar',
    points: 'Luminol Coins',
    pointsReview: 'Balance under review',
    pointsBody:
      'Rewards are not active yet. The academy will announce the conditions before launch.',
    support: 'Need a hand?',
    supportBody:
      'Questions about registration or course materials? The academy team is here to help.',
    contact: 'Contact the academy',
    consultation: 'Request a consultation',
  },
  fr: {
    today: 'Mon espace de travail',
    next: 'Prochaines séances',
    zone: 'Heure d’Algérie',
    noSessions: 'Aucune séance planifiée.',
    calendar: 'Ouvrir le calendrier',
    points: 'Luminol Coins',
    pointsReview: 'Solde en cours de vérification',
    pointsBody:
      'Les récompenses ne sont pas encore actives. L’académie annoncera les conditions avant le lancement.',
    support: 'Besoin d’aide ?',
    supportBody:
      'Une question sur l’inscription ou les supports ? L’équipe de l’académie est là pour vous aider.',
    contact: 'Contacter l’académie',
    consultation: 'Demander une consultation',
  },
  ar: {
    today: 'مساحة دراستي',
    next: 'الحصص القادمة',
    zone: 'توقيت الجزائر',
    noSessions: 'لا توجد حصص مجدولة حالياً.',
    calendar: 'فتح التقويم',
    points: 'عملات لومينول',
    pointsReview: 'الرصيد قيد المراجعة',
    pointsBody:
      'المكافآت غير مفعّلة بعد. ستعلن الأكاديمية عن الشروط قبل الإطلاق.',
    support: 'تحتاج إلى مساعدة؟',
    supportBody:
      'هل لديك سؤال حول التسجيل أو مواد التكوين؟ فريق الأكاديمية هنا لمساعدتك.',
    contact: 'تواصل مع الأكاديمية',
    consultation: 'اطلب استشارة',
  },
} as const;
export function StudentSidePanel({
  locale,
  sessions,
  now,
}: {
  locale: Locale;
  sessions: readonly LearnerSessionScheduleItem[];
  now: Date;
}) {
  const t = copy[locale];
  return (
    <aside className="student-side-panel" aria-label={t.today}>
      <section className="student-rail-card">
        <StudentCalendarMonth
          locale={locale}
          now={now.toISOString()}
          compact
          events={sessions.map((s) => ({
            id: s.id,
            title: s.title ?? s.course.title,
            startsAt: s.startsAt.toISOString(),
            timeZone: s.timeZone,
          }))}
        />
        <h2>{t.next}</h2>
        <p>
          <small>{t.zone}</small>
        </p>
        <div className="student-rail-sessions">
          {sessions.length ? (
            sessions.slice(0, 3).map((session) => (
              <article key={session.id}>
                <span className="rail-date-marker" aria-hidden="true">
                  •
                </span>
                <div>
                  <strong dir="auto">
                    {session.title ?? session.course.title}
                  </strong>
                  <time dateTime={session.startsAt.toISOString()}>
                    {formatLocalizedDate(session.startsAt, locale, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: ACADEMY_CALENDAR_TIME_ZONE,
                    })}
                  </time>
                </div>
              </article>
            ))
          ) : (
            <p>{t.noSessions}</p>
          )}
        </div>
        <a
          className="student-calendar-link"
          href={localizeHref(locale, '/schedule')}
        >
          {t.calendar}
        </a>
      </section>
    </aside>
  );
}
