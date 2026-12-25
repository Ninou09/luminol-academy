import type { Locale } from '@luminol/localization';
import { ShortlistButton } from '../../components/programme-shortlist';
import {
  catalogueDate,
  catalogueFactsCopy,
  getOutlineVariants,
  trainingFormat,
} from '../../lib/catalogue-facts';
import { localizeProgrammeDelivery } from '../../lib/programme-presentation';
import { eventsCopy } from '../../lib/events';
import {
  eventRegistrationHref,
  isNativeWaitlistOpen,
  nativeWaitlistEnabled,
  nativeWaitlistPreview,
  nativeWaitlistHref,
} from '../../lib/native-waitlist.server';
import { NativeWaitlistDialog } from '../../components/native-waitlist-dialog';
import { getPublicCopy } from '../../lib/public-localization';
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
  details,
  factsLabel,
  fallbackImage,
  action,
  outline = false,
  waitlistDialog,
}: {
  id: string;
  locale: Locale;
  school: SchoolSlug;
  title: string;
  summary?: string | undefined;
  status: string;
  details: readonly string[];
  factsLabel?: string;
  fallbackImage: PeoplePhoto;
  action?: { href: string; label: string } | undefined;
  outline?: boolean;
  waitlistDialog?: { preview: boolean; href: string } | undefined;
}) {
  const cover = getProgrammeCover(
    id === 'act-therapy-techniques-course'
      ? 'acceptance-commitment-therapy-act'
      : id,
  );
  const image = cover ?? fallbackImage;
  const credit =
    image.credit ?? (cover ? programmeCoverCredit : illustrativePhotoCredit);
  const titleId = `catalogue-reference-${id}`;
  return (
    <article
      data-reveal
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
        data-media-crop={image.credit?.crop ?? 'center-center'}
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
        <ul className={styles.tags} aria-label={factsLabel}>
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
        <div className={styles.cardActions}>
          {action &&
            (waitlistDialog ? (
              <NativeWaitlistDialog
                locale={locale}
                copy={getPublicCopy(locale).form}
                className={styles.primaryAction}
                label={action.label}
                title={title}
                href={waitlistDialog.href}
                preview={waitlistDialog.preview}
              />
            ) : (
              <a
                className={styles.primaryAction}
                href={action.href}
                aria-label={`${action.label} · ${title}`}
                data-editorial-primary
              >
                {action.label}{' '}
                <span className="external-arrow" aria-hidden="true" />
              </a>
            ))}
          <ShortlistButton slug={id} title={title} locale={locale} />
        </div>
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
      factsLabel={catalogueFactsCopy[locale].outlineFormat}
      details={[
        text.language,
        ...getOutlineVariants(entry.slug, locale).map(({ label, duration }) =>
          [label, duration].filter(Boolean).join(' · '),
        ),
      ]}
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
  const date = event.date ? catalogueDate(locale, event.date) : copy.dateTbc;
  const format = localizeProgrammeDelivery(locale, trainingFormat(event));
  const registrationHref = eventRegistrationHref(locale, event);
  const preview = nativeWaitlistPreview();
  const dialog =
    isNativeWaitlistOpen(event) && (nativeWaitlistEnabled() || preview);
  return (
    <ReferenceCard
      id={event.id}
      locale={locale}
      school={school}
      title={event.title[locale]}
      summary={event.audience?.[locale]}
      status={event.status === 'waitlist' ? copy.waitlist : date}
      details={[
        ...(event.status === 'waitlist' && event.date ? [date] : []),
        copy.paid,
        ...(format ? [format] : []),
      ]}
      fallbackImage={image}
      waitlistDialog={
        dialog ? { preview, href: nativeWaitlistHref(locale) } : undefined
      }
      action={
        registrationHref
          ? {
              href: registrationHref,
              label:
                event.status === 'waitlist' ? copy.joinWaitlist : copy.details,
            }
          : undefined
      }
    />
  );
}
