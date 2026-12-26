import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { ShortlistButton } from '../../components/programme-shortlist';
import {
  catalogueDate,
  catalogueFactsCopy,
  getOutlineVariants,
  trainingFormat,
} from '../../lib/catalogue-facts';
import {
  localizeProgrammeDelivery,
  localizeProgrammeViewAction,
} from '../../lib/programme-presentation';
import { eventsCopy } from '../../lib/events';
import {
  eventRegistrationHref,
  isNativeWaitlistOpen,
  nativeWaitlistEnabled,
  nativeWaitlistPreview,
  nativeWaitlistHref,
  nativeProgrammeInterestEnabled,
} from '../../lib/native-waitlist.server';
import { NativeWaitlistDialog } from '../../components/native-waitlist-dialog';
import { getPublicCopy } from '../../lib/public-localization';
import Image from 'next/image';

import {
  illustrativePhotoCredit,
  peoplePhotos,
  type PeoplePhoto,
} from '../../lib/people-photos';
import { getProgrammeCatalogueCover } from '../../lib/programme-catalogue-covers';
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

const enquiryCopy = {
  en: {
    status: 'Enquire about availability',
    action: 'Request information',
  },
  fr: {
    status: 'Disponibilité sur demande',
    action: 'Demander des informations',
  },
  ar: {
    status: 'استفسر عن توفر البرنامج',
    action: 'اطلب معلومات',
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
  enquiry,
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
  enquiry?:
    | {
        school?: 'TRAINING';
        label: string;
        href: string;
        preview: boolean;
        source: 'reviewed-outline' | 'published-programme';
      }
    | undefined;
}) {
  const catalogueCover = getProgrammeCatalogueCover(id);
  const cover =
    catalogueCover ??
    getProgrammeCover(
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
      data-catalogue-theme={catalogueCover?.theme}
      data-programme-outline-card={outline || undefined}
      data-paid-training-card={!outline || undefined}
    >
      <Image
        className={styles.image}
        src={image.src}
        alt={image.alt[locale]}
        quality={catalogueCover ? 90 : 75}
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
            <Link className={styles.titleLink} href={action.href}>
              {title}
            </Link>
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
                {!outline && id !== 'short-term-therapies' && (
                  <span className="external-arrow" aria-hidden="true" />
                )}
              </a>
            ))}
          {enquiry && (
            <NativeWaitlistDialog
              locale={locale}
              copy={getPublicCopy(locale).form}
              className={styles.secondaryAction}
              label={enquiry.label}
              title={title}
              href={enquiry.href}
              preview={enquiry.preview}
              programme={{
                slug: id,
                school: enquiry.school ?? 'PSYCHOLOGY',
                source: enquiry.source,
              }}
              intent="interest"
            />
          )}
          {!outline && id === 'short-term-therapies' && !enquiry ? (
            <Link
              href={localizeHref(locale, `/programmes/${id}`)}
              className={styles.secondaryAction}
            >
              {localizeProgrammeViewAction(locale)}
            </Link>
          ) : null}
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
  const text = enquiryCopy[locale];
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
        ...(entry.paid ? [eventsCopy[locale].paid] : []),
        ...getOutlineVariants(entry.slug, locale).map(({ label, duration }) =>
          [label, duration].filter(Boolean).join(' · '),
        ),
      ]}
      fallbackImage={peoplePhotos.academyLecture}
      action={{
        href: localizeHref(locale, catalogueOutlineHref(entry.slug)),
        label: localizeProgrammeViewAction(locale),
      }}
      enquiry={{
        href: localizeHref(
          locale,
          `/contact?programme=${entry.slug}&intake=programme${entry.slug === 'acceptance-commitment-therapy-act' ? '' : '&source=reviewed-outline'}#contact-form`,
        ),
        label: text.action,
        preview:
          entry.slug === 'acceptance-commitment-therapy-act' ||
          !nativeProgrammeInterestEnabled(),
        source:
          entry.slug === 'acceptance-commitment-therapy-act'
            ? 'published-programme'
            : 'reviewed-outline',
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
  const shortTerm = event.id === 'short-term-therapies';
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
        !shortTerm && dialog
          ? { preview, href: nativeWaitlistHref(locale) }
          : undefined
      }
      enquiry={
        shortTerm
          ? {
              label: enquiryCopy[locale].action,
              href: localizeHref(
                locale,
                `/contact?programme=${event.id}&intake=programme&source=reviewed-outline#contact-form`,
              ),
              preview: !nativeProgrammeInterestEnabled(),
              source: 'reviewed-outline',
              school: 'TRAINING',
            }
          : undefined
      }
      action={
        shortTerm
          ? {
              href: localizeHref(locale, `/programmes/${event.id}`),
              label: localizeProgrammeViewAction(locale),
            }
          : registrationHref
            ? {
                href: registrationHref,
                label:
                  event.status === 'waitlist'
                    ? copy.joinWaitlist
                    : copy.details,
              }
            : undefined
      }
    />
  );
}
