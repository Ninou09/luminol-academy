import {
  formatLocalizedDate,
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import type { LearnerSessionScheduleItem } from '../lib/learner-session-schedule';
import type { LuminolPointsBalance } from '@luminol/database';
import { getWebsiteHref } from '../lib/website-url';

const copy = {
  en: {
    today: 'Study desk',
    next: 'Upcoming sessions',
    noSessions: 'No sessions scheduled yet.',
    calendar: 'Open calendar',
    points: 'Luminol Points',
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
    noSessions: 'Aucune séance planifiée.',
    calendar: 'Ouvrir le calendrier',
    points: 'Points Luminol',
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
    noSessions: 'لا توجد حصص مجدولة حالياً.',
    calendar: 'فتح التقويم',
    points: 'نقاط لومينول',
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
  demo = false,
  points = null,
}: {
  locale: Locale;
  sessions: readonly LearnerSessionScheduleItem[];
  now: Date;
  demo?: boolean;
  points?: LuminolPointsBalance | null;
}) {
  const t = copy[locale];
  return (
    <aside className="student-side-panel" aria-label={t.today}>
      <section className="student-rail-card">
        <p className="student-kicker">{t.today}</p>
        <div className="student-rail-date">
          <strong>
            {formatLocalizedDate(now, locale, {
              day: 'numeric',
              timeZone: 'Africa/Algiers',
            })}
          </strong>
          <span>
            {formatLocalizedDate(now, locale, {
              month: 'long',
              year: 'numeric',
              weekday: 'long',
              timeZone: 'Africa/Algiers',
            })}
          </span>
        </div>
        <h2>{t.next}</h2>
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
                      timeZone: session.timeZone,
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
          href={demo ? '#demo-calendar' : localizeHref(locale, '/schedule')}
        >
          {t.calendar}
        </a>
      </section>
      <section
        className="student-rail-card student-points-card"
        id={demo ? 'demo-points-rail' : 'points-title'}
      >
        <p className="student-kicker">Luminol Academy</p>
        <h2>{t.points}</h2>
        {demo ? (
          <strong className="rail-points-number">
            {formatLocalizedNumber(120, locale)}
          </strong>
        ) : points ? (
          points.reviewRequired ? (
            <p>{t.pointsReview}</p>
          ) : (
            <strong className="rail-points-number">
              {formatLocalizedNumber(points.availablePoints, locale)}
            </strong>
          )
        ) : (
          <p>{t.pointsBody}</p>
        )}
        {(demo || points) && (
          <a
            href={
              demo
                ? '#demo-points'
                : localizeHref(locale, '/account#points-title')
            }
            className="student-calendar-link"
          >
            {t.points}
          </a>
        )}
      </section>
      <section className="student-rail-card">
        <h2>{t.support}</h2>
        <p>{t.supportBody}</p>
        <a
          className="student-calendar-link"
          href={demo ? '#demo-contact' : getWebsiteHref(locale, '/contact')}
        >
          {t.contact}
        </a>
        <a
          className="student-calendar-link"
          href={
            demo
              ? '#demo-consultation'
              : getWebsiteHref(locale, '/consultations')
          }
        >
          {t.consultation}
        </a>
      </section>
    </aside>
  );
}
