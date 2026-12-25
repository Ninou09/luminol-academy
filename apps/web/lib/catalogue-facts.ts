import type { Locale } from '@luminol/localization';
import { algeriaDay } from './events';
import type { PublishedEvent } from './public-events';
import {
  getReviewedProgrammeOutline,
  canonicalReviewedProgrammeSlug,
} from './reviewed-programme-outlines';

type Duration = { hours: number; moreThan?: true } | { days: number };
type OutlineFacts = { inPerson?: Duration; online?: Duration | true };

// Durations refer to the formats shown on the linked Academy outlines.
const outlineFacts: Readonly<Record<string, OutlineFacts>> = {
  'cbt-techniques-course': { inPerson: { hours: 40 }, online: { hours: 40 } },
  'eft-training-course': { inPerson: { days: 2 }, online: true },
  'marriage-counseling-course': {
    inPerson: { hours: 24, moreThan: true },
    online: true,
  },
  'family-counselor-course': { inPerson: { hours: 40 }, online: { hours: 40 } },
  'schema-therapy-course': { inPerson: { hours: 18 }, online: true },
  'learning-difficulties-course': {
    inPerson: { hours: 30 },
    online: { hours: 30 },
  },
  'child-psychology-diagnosis-intervention': {
    inPerson: { hours: 30, moreThan: true },
    online: { hours: 30, moreThan: true },
  },
  'acceptance-commitment-therapy-act': {
    inPerson: { hours: 30 },
    online: { hours: 30 },
  },
  'effective-parenting-program': { online: true },
  'learning-difficulties-parents-teachers': { inPerson: { days: 3 } },
};

export function getOutlineAudience(slug: string, locale: Locale) {
  return (
    getReviewedProgrammeOutline(canonicalReviewedProgrammeSlug(slug))?.audience[
      locale
    ].join(' · ') || null
  );
}

export const catalogueFactsCopy = {
  en: {
    outlineFormat: 'Format in the published course outline',
    more: 'More than',
    inPerson: 'In person',
    online: 'Online',
    cohort: 'Next announced date',
  },
  fr: {
    outlineFormat: 'Modalité du plan de formation publié',
    more: 'Plus de',
    inPerson: 'En présentiel',
    online: 'En ligne',
    cohort: 'Prochaine date annoncée',
  },
  ar: {
    outlineFormat: 'صيغة التقديم في المحاور المنشورة',
    more: 'أكثر من',
    inPerson: 'حضوريًا',
    online: 'عبر الإنترنت',
    cohort: 'الموعد القادم المُعلن',
  },
} as const;

export function teachingHours(locale: Locale, hours: number) {
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'hour',
    unitDisplay: 'long',
  }).format(hours);
}

export function getOutlineVariants(slug: string, locale: Locale) {
  const facts = outlineFacts[canonicalReviewedProgrammeSlug(slug)];
  if (!facts) return [];
  const copy = catalogueFactsCopy[locale];
  const format = (duration: Duration | true) => {
    if (duration === true) return null;
    if ('days' in duration) {
      return new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: 'day',
        unitDisplay: 'long',
      }).format(duration.days);
    }
    const hours = teachingHours(locale, duration.hours);
    return duration.moreThan ? `${copy.more} ${hours}` : hours;
  };
  return [
    ...(facts.inPerson
      ? [
          {
            mode: 'IN_PERSON' as const,
            label: copy.inPerson,
            duration: format(facts.inPerson),
          },
        ]
      : []),
    ...(facts.online
      ? [
          {
            mode: 'ONLINE' as const,
            label: copy.online,
            duration: format(facts.online),
          },
        ]
      : []),
  ];
}

export function trainingFormat(event: PublishedEvent) {
  if (event.venue === 'blida') return 'IN_PERSON';
  if (event.venue === 'zoom') return 'ONLINE';
  return null;
}

export function catalogueDate(locale: Locale, date: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'Africa/Algiers',
  }).format(new Date(`${date}T12:00:00+01:00`));
}

export function publishedCohortDate(
  date: string | null | undefined,
  now = new Date(),
) {
  return date && date >= algeriaDay.format(now) ? date : null;
}
