import { localizeHref, type Locale } from '@luminol/localization';
import { academyArchive } from '../lib/academy-archive';
import { familyAfterTrauma, luminolEvents } from '../lib/events';
import { PhotoCard } from './live-photo';
import styles from './academy-story.module.css';

export function AcademyStory({ locale }: { locale: Locale }) {
  const copy = {
    en: [
      'The academy through time',
      'Luminol Academy opens in Blida',
      'Today',
      'Explore the three schools',
      'Archive photographs illustrate academy life. They are not dated records of these events.',
    ],
    fr: [
      'L’académie au fil du temps',
      'Création de Luminol Academy à Blida',
      'Aujourd’hui',
      'Découvrir les trois écoles',
      'Les photos d’archives illustrent la vie de l’académie sans dater ces événements.',
    ],
    ar: [
      'محطات في مسيرة الأكاديمية',
      'تأسيس أكاديمية لومينول في البليدة',
      'اليوم',
      'استكشف المدارس الثلاث',
      'صور الأرشيف من حياة الأكاديمية وليست توثيقًا مؤرخًا لهذه الفعاليات.',
    ],
  }[locale];
  const moments = [
    { date: '2019', title: copy[1], href: '/about/founder' },
    ...[
      familyAfterTrauma,
      ...luminolEvents.filter((e) => e.id === 'adhd-family-2026-11-20'),
    ].map((e) => ({
      date: e.date!,
      title: e.title[locale],
      href: e.pageHref ?? '/events',
    })),
    { date: '', title: copy[3], href: '/schools' },
  ];
  return (
    <section className={styles.story} aria-labelledby="academy-years">
      <h2 id="academy-years">{copy[0]}</h2>
      <ol>
        {moments.map((item, i) => (
          <li data-reveal key={item.date}>
            <a href={localizeHref(locale, item.href)}>
              {item.date.length > 4 ? (
                <time dateTime={item.date}>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: 'medium',
                    timeZone: 'UTC',
                  }).format(new Date(item.date))}
                </time>
              ) : (
                <strong>{item.date || copy[2]}</strong>
              )}
              <PhotoCard
                photo={
                  [
                    academyArchive.founder,
                    academyArchive.drawing,
                    academyArchive.patterns,
                    academyArchive.classroom,
                  ][i]!
                }
                locale={locale}
                sizes="(max-width:720px) 45vw,22vw"
                className={styles.memory}
              />
              <span>{item.title} ↗</span>
            </a>
          </li>
        ))}
      </ol>
      <p>{copy[4]}</p>
    </section>
  );
}
