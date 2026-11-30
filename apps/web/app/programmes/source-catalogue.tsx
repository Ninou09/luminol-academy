import { localizeHref, type Locale } from '@luminol/localization';

import { eventsCopy, hasEventEnded } from '../../lib/events';
import {
  clinicalPathways,
  familyPathways,
  founderProgrammeSource,
} from '../../lib/psychology-library';
import { getPublicEvents, isEventScheduled } from '../../lib/public-events';
import { getUpcomingWorkshops } from '../../lib/workshop-plan';
import styles from './page.module.css';

const labels = {
  en: {
    founder: 'Programmes from the founder’s site',
    founderIntro:
      'Course outlines published by Kheddaoui Fettouma in Arabic. Check the original page for availability and enrolment details.',
    outline: 'Open the original outline',
    source: 'See the full source list',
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
    founder: 'Programmes du site de la fondatrice',
    founderIntro:
      'Plans de cours publiés en arabe par Kheddaoui Fettouma. Consultez la page d’origine pour les disponibilités et les modalités d’inscription.',
    outline: 'Consulter le plan original',
    source: 'Voir la liste sur le site de la fondatrice',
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
    founder: 'البرامج على موقع المؤسّسة',
    founderIntro:
      'محاور دورات نشرتها خداوي فطومة باللغة العربية. اطّلع على الصفحة الأصلية لمعرفة التوفّر وشروط التسجيل.',
    outline: 'اطّلع على المحاور الأصلية',
    source: 'عرض القائمة على موقع المؤسّسة',
    paid: 'تكوينات ولقاءات مدفوعة',
    agenda: 'الورش المدفوعة المقترحة',
    agendaIntro: 'ستؤكد الأكاديمية المواعيد ورسوم المشاركة لكل ورشة على حدة.',
    archive: 'لقاء سابق',
    waitlist: 'قائمة الانتظار مفتوحة',
    dateTbc: 'الموعد قيد التأكيد',
    details: 'استعرض الفعاليات',
  },
} as const;

export async function SourceCatalogue({
  locale,
  hasPublishedAct,
}: {
  locale: Locale;
  hasPublishedAct: boolean;
}) {
  const text = labels[locale];
  const outlines = [...clinicalPathways, ...familyPathways].filter(
    ({ slug }) => !hasPublishedAct || slug !== 'act-therapy-techniques-course',
  );
  const now = new Date();
  const paidEvents = (await getPublicEvents()).filter(
    (event) => event.free === false && isEventScheduled(event),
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
      <section aria-labelledby="founder-catalogue-title">
        <h2 id="founder-catalogue-title">{text.founder}</h2>
        <p>{text.founderIntro}</p>
        <ul className={styles.sourceGrid}>
          {outlines.map((outline) => (
            <li key={outline.slug}>
              <h3>{outline.title[locale]}</h3>
              <p>{outline.summary[locale]}</p>
              <a
                href={new URL('/' + outline.slug, founderProgrammeSource).href}
              >
                {text.outline} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
        <a href={founderProgrammeSource}>
          {text.source} <span aria-hidden="true">↗</span>
        </a>
      </section>
      {paidEvents.length > 0 && (
        <section aria-labelledby="paid-catalogue-title">
          <h2 id="paid-catalogue-title">{text.paid}</h2>
          <ul className={styles.sourceGrid}>
            {paidEvents.map((event) => {
              const closed = hasEventEnded(event, now);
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
                  {!closed && event.registerHref && (
                    <a href={event.registerHref}>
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
