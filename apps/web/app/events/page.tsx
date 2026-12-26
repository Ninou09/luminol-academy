import { WorkshopSettingPhoto } from './workshop-setting-photo';
import { aboutPhotos, momentPhotos } from '../../lib/people-photos';
import type { Metadata } from 'next';

import { buildPublicMetadata } from '../../lib/public-metadata';
import { publicSearch } from '../../lib/public-seo';

import { EventsSection } from '../../components/events-section';
import { PhotoCard } from '../../components/live-photo';
import { SiteHeader, SiteFooter } from '../../components/site-shell';
import { academyArchive, academyArchiveLabel } from '../../lib/academy-archive';
import { brandSeries } from '../../lib/brand-series-photos';

import { getRequestLocale } from '../../lib/request-locale';
import { getEventSchedule } from '../../lib/public-events';
import { getUpcomingWorkshops } from '../../lib/workshop-plan';
import { WorkshopAgenda } from './agenda';
import styles from './page.module.css';

const copy = {
  en: {
    titleLead: 'Events &',
    titleAccent: 'workshops',
    intro:
      'Explore Luminol’s recent psychology sessions and the proposed schedule for upcoming workshops.',
    recent: 'Recent sessions',
    settings: 'Online and in-person workshops',
    upcoming: 'Upcoming workshops',
  },
  fr: {
    titleLead: 'Événements',
    titleAccent: 'et ateliers',
    intro:
      'Découvrez les rencontres récentes en psychologie et le calendrier prévisionnel des prochains ateliers.',
    recent: 'Rencontres récentes',
    settings: 'Ateliers en ligne et en présentiel',
    upcoming: 'Ateliers à venir',
  },
  ar: {
    titleLead: 'الفعاليات',
    titleAccent: 'والورش',
    intro:
      'تعرّف على لقاءات لومينول النفسية الأخيرة والجدول المقترح للورش القادمة.',
    recent: 'اللقاءات الأخيرة',
    settings: 'ورش عن بُعد وورش حضورية',
    upcoming: 'الورش القادمة',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return buildPublicMetadata(
    locale,
    '/events',
    publicSearch['/events'][locale],
  );
}

export default async function EventsArchive() {
  const locale = await getRequestLocale();
  const text = copy[locale];
  const now = new Date();
  const workshops = getUpcomingWorkshops(now);
  const schedule = await getEventSchedule(now);
  return (
    <>
      <SiteHeader locationPathname="/events" />
      <main
        data-edition="events"
        id="main-content"
        tabIndex={-1}
        className={styles.page}
      >
        <section className={styles.hero} aria-labelledby="events-page-title">
          <div className={styles.heroCopy}>
            <div className={styles.heroTitle}>
              <p data-kicker>Luminol Academy</p>
              <h1 id="events-page-title" data-editorial-heading="hero">
                <span>{text.titleLead}</span>{' '}
                <span className={styles.titleAccent}>{text.titleAccent}</span>
              </h1>
            </div>
            <div className={styles.titleRule} aria-hidden="true">
              <span />
              <svg viewBox="0 0 64 28" fill="none">
                <path d="M0 14h13l9-9 10 9 10-9 9 9h13M13 14l9 9 10-9 10 9 9-9M32 2v24" />
                <path d="M32 6l8 8-8 8-8-8z" />
              </svg>
              <span />
            </div>
            <p>{text.intro}</p>
            <div className={styles.actions}>
              <a data-editorial-primary href="#events-recent">
                {text.recent}
              </a>
              {workshops.length ? (
                <a href="#upcoming-workshops">{text.upcoming}</a>
              ) : null}
            </div>
          </div>
          <div className={styles.heroShowcase}>
            <div className={styles.heroFrame} data-events-photo-arrival>
              <PhotoCard
                className={styles.heroPhoto}
                photo={academyArchive.seminar}
                locale={locale}
                sizes="(max-width: 760px) 90vw, (max-width: 1320px) 42vw, 560px"
                caption
                priority
              />
              <span className={styles.frameOrnament} aria-hidden="true" />
            </div>
            <div className={styles.photoCredit}>
              <span aria-hidden="true" />
              {academyArchiveLabel[locale]}
              <span aria-hidden="true" />
            </div>
          </div>
        </section>
        <EventsSection locale={locale} schedule={schedule} />
        <WorkshopAgenda locale={locale} workshops={workshops} />
        <section
          data-reveal
          className={styles.settings}
          aria-labelledby="event-settings-title"
        >
          <h2 id="event-settings-title" data-editorial-heading="section">
            {text.settings}
          </h2>
          <div className={styles.settingsPhotos}>
            <WorkshopSettingPhoto
              locale={locale}
              label={
                {
                  en: 'Online workshops',
                  fr: 'Ateliers en ligne',
                  ar: 'ورش عن بُعد',
                }[locale]
              }
              photos={[brandSeries.online, momentPhotos.onlineCourseFlatlay]}
            />
            <WorkshopSettingPhoto
              locale={locale}
              label={
                {
                  en: 'In-person workshops',
                  fr: 'Ateliers en présentiel',
                  ar: 'ورش حضورية',
                }[locale]
              }
              photos={[
                brandSeries.inperson,
                {
                  ...aboutPhotos.event,
                  alt: {
                    en: 'Illustrative scene of a participant asking a question in a workshop',
                    fr: 'Scène illustrative d’une participante qui pose une question pendant un atelier',
                    ar: 'مشهد توضيحي لمشاركة تطرح سؤالًا أثناء ورشة',
                  },
                },
              ]}
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
