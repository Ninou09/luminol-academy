import type { Locale } from '@luminol/localization';
import { eventsCopy } from '../../lib/events';
import Image from 'next/image';

import {
  illustrativePhotoCredit,
  peoplePhotos,
  type PeoplePhoto,
} from '../../lib/people-photos';
import {
  getProgrammeCover,
  programmeCoverCredit,
} from '../../lib/programme-covers';
import {
  catalogueOutlineHref,
  type getCatalogueOutlines,
  type getPaidTrainingRows,
} from '../../lib/catalogue-entries';
import { getSchools, type SchoolSlug } from '../../lib/schools';
import styles from './page.module.css';

const copy = {
  en: {
    status: 'Course outline',
    action: 'View course outline',
    language: 'Original outline in Arabic',
  },
  fr: {
    status: 'Présentation du cours',
    action: 'Voir la présentation du cours',
    language: 'Présentation originale en arabe',
  },
  ar: {
    status: 'محاور الدورة',
    action: 'اطّلع على محاور الدورة',
    language: 'المحاور الأصلية بالعربية',
  },
} as const;

function ReferenceCard({
  id,
  locale,
  school,
  title,
  summary,
  status,
  detail,
  fallbackImage,
  action,
  outline = false,
}: {
  id: string;
  locale: Locale;
  school: SchoolSlug;
  title: string;
  summary?: string | undefined;
  status: string;
  detail: string;
  fallbackImage: PeoplePhoto;
  action?: { href: string; label: string } | undefined;
  outline?: boolean;
}) {
  const cover = getProgrammeCover(
    id === 'act-therapy-techniques-course'
      ? 'acceptance-commitment-therapy-act'
      : id,
  );
  const image = cover ?? fallbackImage;
  const credit = cover ? programmeCoverCredit : illustrativePhotoCredit;
  const titleId = `catalogue-reference-${id}`;
  return (
    <article
      className={styles.card}
      aria-labelledby={titleId}
      data-programme-outline-card={outline || undefined}
      data-paid-training-card={!outline || undefined}
    >
      <Image
        className={styles.image}
        src={image.src}
        alt={image.alt[locale]}
        width={image.width}
        height={image.height}
        sizes="(max-width: 580px) 92vw, (max-width: 920px) 45vw, 370px"
        data-media-source={credit.source}
        data-media-license={credit.license}
        data-media-crop="center-center"
      />
      <div className={styles.cardBody}>
        <div className={styles.meta}>
          <span>{getSchools(locale)[school].name}</span>
          <span data-enrolment={outline ? 'outline' : 'waitlist'}>
            {status}
          </span>
        </div>
        <h3 id={titleId} dir="auto">
          {action && outline ? (
            <a className={styles.titleLink} href={action.href}>
              {title}
            </a>
          ) : (
            title
          )}
        </h3>
        {summary && <p dir="auto">{summary}</p>}
        <ul className={styles.tags}>
          <li>{detail}</li>
        </ul>
        {action && (
          <div className={styles.cardActions}>
            <a
              className={styles.primaryAction}
              href={action.href}
              aria-label={`${action.label} · ${title}`}
              data-editorial-primary
            >
              {action.label} <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
export function CatalogueOutline({
  entry,
  locale,
}: {
  entry: ReturnType<typeof getCatalogueOutlines>[number];
  locale: Locale;
}) {
  const text = copy[locale];
  return (
    <ReferenceCard
      id={entry.slug}
      locale={locale}
      school="psychology"
      title={entry.title[locale]}
      summary={entry.summary[locale]}
      status={text.status}
      detail={text.language}
      fallbackImage={peoplePhotos.academyLecture}
      action={{
        href: catalogueOutlineHref(entry.slug),
        label: text.action,
      }}
      outline
    />
  );
}

export function CataloguePaidTraining({
  row,
  locale,
}: {
  row: ReturnType<typeof getPaidTrainingRows>[number];
  locale: Locale;
}) {
  const { event, image, school } = row;
  const copy = eventsCopy[locale];
  const date = event.date
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeZone: 'Africa/Algiers',
      }).format(new Date(`${event.date}T12:00:00+01:00`))
    : copy.dateTbc;
  return (
    <ReferenceCard
      id={event.id}
      locale={locale}
      school={school}
      title={event.title[locale]}
      summary={event.audience?.[locale]}
      status={event.status === 'waitlist' ? copy.waitlist : date}
      detail={
        event.status === 'waitlist' && event.date
          ? `${copy.paid} · ${date}`
          : copy.paid
      }
      fallbackImage={image}
      action={
        event.registerHref
          ? {
              href: event.registerHref,
              label:
                event.status === 'waitlist' ? copy.joinWaitlist : copy.details,
            }
          : undefined
      }
    />
  );
}
