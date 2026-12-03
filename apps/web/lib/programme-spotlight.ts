import { localizeHref, type Locale } from '@luminol/localization';

import { buildProgrammeContactHref } from './programme-contact';
import {
  isProgrammeWaitlist,
  localizeProgrammeDelivery,
  localizeProgrammeEnquiryAction,
  localizeProgrammePublicCopy,
  localizeProgrammeWaitlistAction,
  localizeProgrammeWaitlistLabel,
} from './programme-presentation';
import { getPublicCopy } from './public-localization';
import {
  buildSanityProgrammeImageUrl,
  type PublicCmsProgramme,
} from './sanity';

export function selectSpotlightProgramme(
  programmes: readonly PublicCmsProgramme[] | null,
) {
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Africa/Algiers',
  }).format(new Date());
  const dated = programmes
    ?.filter(
      ({ publicCohort }) =>
        publicCohort?.startsOn &&
        publicCohort.startsOn >= today &&
        publicCohort.status !== 'closed',
    )
    .sort((a, b) =>
      a.publicCohort!.startsOn!.localeCompare(b.publicCohort!.startsOn!),
    );
  return (
    dated?.[0] ??
    programmes?.find((entry) => entry.school === 'psychology') ??
    programmes?.[0] ??
    null
  );
}

export function formatConfirmedCohort(
  locale: Locale,
  programme: PublicCmsProgramme,
) {
  const cohort = programme.publicCohort;
  const details: string[] = [];
  if (cohort?.startsOn) {
    details.push(
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeZone: 'Africa/Algiers',
      }).format(new Date(`${cohort.startsOn}T12:00:00+01:00`)),
    );
  }
  if (cohort?.feeDzd != null) {
    details.push(
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'DZD',
        maximumFractionDigits: 0,
      }).format(cohort.feeDzd),
    );
  }
  const status = cohort?.status
    ? {
        en: {
          open: 'Enrolment open',
          waitlist: 'Waiting list',
          closed: 'Enrolment closed',
        },
        fr: {
          open: 'Inscriptions ouvertes',
          waitlist: 'Liste d’attente',
          closed: 'Inscriptions closes',
        },
        ar: {
          open: 'التسجيل مفتوح',
          waitlist: 'قائمة الانتظار',
          closed: 'التسجيل مغلق',
        },
      }[locale][cohort.status]
    : undefined;
  return { details, status };
}

export function getProgrammeSpotlightPresentation(
  locale: Locale,
  programme: PublicCmsProgramme,
) {
  const copy = getPublicCopy(locale).programmes;
  const cohort = formatConfirmedCohort(locale, programme);
  const isWaitlist =
    programme.publicCohort?.status === 'waitlist' ||
    (!programme.publicCohort?.status &&
      isProgrammeWaitlist(programme.slug.current));
  const publicCopy = localizeProgrammePublicCopy(locale, programme);
  const delivery = isWaitlist
    ? null
    : localizeProgrammeDelivery(locale, programme.delivery);
  // Suppress last-cohort logistics and imagery for waitlists. The Sanity read
  // boundary has already restricted image data to publication-approved assets.
  const asset =
    !isWaitlist && programme.image
      ? {
          src: buildSanityProgrammeImageUrl(programme.image),
          alt: programme.image.alt,
          source: 'sanity' as const,
        }
      : null;
  return {
    isWaitlist,
    asset,
    ...publicCopy,
    status:
      cohort.status ??
      (isWaitlist ? localizeProgrammeWaitlistLabel(locale) : copy.published),
    details: [
      ...cohort.details,
      ...(isWaitlist
        ? []
        : [
            ...programme.languages.map(
              (language) => copy.languageNames[language],
            ),
            ...(delivery ? [delivery] : []),
          ]),
    ],
    enquiryAction: isWaitlist
      ? localizeProgrammeWaitlistAction(locale)
      : localizeProgrammeEnquiryAction(locale),
    programmeHref: localizeHref(
      locale,
      `/programmes/${programme.slug.current}`,
    ),
    contactHref: buildProgrammeContactHref(locale, programme.slug.current),
  };
}
