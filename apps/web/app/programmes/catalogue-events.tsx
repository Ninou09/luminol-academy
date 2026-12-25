import { eventRegistrationHref } from '../../lib/native-waitlist.server';
import { localizeHref, type Locale } from '@luminol/localization';

import { eventsCopy, hasEventEnded } from '../../lib/events';
import { isEventScheduled, type PublishedEvent } from '../../lib/public-events';
import { getUpcomingWorkshops } from '../../lib/workshop-plan';
import styles from './page.module.css';

const labels = {
  en: {
    paid: 'Paid training and sessions',
    agenda: 'Proposed paid workshops',
    agendaIntro:
      'The academy will confirm dates and participation fees separately.',
    archive: 'Past session',
    waitlist: 'Waitlist open',
    dateTbc: 'Date to be announced',
    details: 'Explore events',
  },
  fr: {
    paid: 'Formations et séances payantes',
    agenda: 'Ateliers payants prévisionnels',
    agendaIntro:
      'L’académie confirmera séparément les dates et les frais de participation.',
    archive: 'Séance passée',
    waitlist: 'Liste d’attente ouverte',
    dateTbc: 'Date à confirmer',
    details: 'Consulter les événements',
  },
  ar: {
    paid: 'تكوينات ولقاءات مدفوعة',
    agenda: 'الورش المدفوعة المقترحة',
    agendaIntro: 'ستؤكد الأكاديمية المواعيد ورسوم المشاركة لكل ورشة على حدة.',
    archive: 'لقاء سابق',
    waitlist: 'قائمة الانتظار مفتوحة',
    dateTbc: 'الموعد قيد التأكيد',
    details: 'استعرض الفعاليات',
  },
} as const;

export function CatalogueEvents({
  locale,
  events,
  exclude,
  now,
}: {
  locale: Locale;
  events: readonly PublishedEvent[];
  exclude: readonly string[];
  now: Date;
}) {
  const text = labels[locale];
  const paidEvents = events.filter(
    (event) =>
      !exclude.includes(event.id) &&
      event.free === false &&
      isEventScheduled(event),
  );
  const workshops = getUpcomingWorkshops(now);
  const formatDate = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-DZ' : locale,
    {
      dateStyle: 'medium',
      timeZone: 'Africa/Algiers',
    },
  );
  const dateLabel = (date: string) =>
    formatDate.format(new Date(`${date}T12:00:00+01:00`));
  return (
    <div className={styles.sourceCatalogue}>
      {paidEvents.length > 0 && (
        <section aria-labelledby="paid-catalogue-title">
          <h2 id="paid-catalogue-title">{text.paid}</h2>
          <ul className={styles.sourceGrid}>
            {paidEvents.map((event) => {
              const closed = hasEventEnded(event, now);
              const registrationHref = eventRegistrationHref(locale, event);
              const date = event.secondDate ?? event.date;
              const status = closed
                ? text.archive
                : event.status === 'waitlist'
                  ? text.waitlist
                  : !date
                    ? text.dateTbc
                    : null;
              return (
                <li key={event.id}>
                  <p>
                    {eventsCopy[locale].paid}
                    {status && ` · ${status}`}
                  </p>
                  <h3>{event.title[locale]}</h3>
                  {date && <time dateTime={date}>{dateLabel(date)}</time>}
                  {event.audience && <p>{event.audience[locale]}</p>}
                  {!closed && registrationHref && (
                    <a href={registrationHref}>
                      {event.status === 'waitlist'
                        ? eventsCopy[locale].joinWaitlist
                        : eventsCopy[locale].details}{' '}
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {closed && (
                    <a href={localizeHref(locale, `/events#event-${event.id}`)}>
                      {text.details}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {workshops.length > 0 && (
        <section aria-labelledby="catalogue-agenda-title">
          <details className={styles.catalogueAgenda}>
            <summary id="catalogue-agenda-title">
              {text.agenda} · {workshops.length}
            </summary>
            <p>{text.agendaIntro}</p>
            <ol>
              {workshops.map((workshop) => (
                <li key={workshop.date}>
                  <time dateTime={workshop.date}>
                    {dateLabel(workshop.date)}
                  </time>
                  <span>{workshop.title[locale]}</span>
                </li>
              ))}
            </ol>
            <a href={localizeHref(locale, '/events#upcoming-workshops')}>
              {text.details}
            </a>
          </details>
        </section>
      )}
    </div>
  );
}
