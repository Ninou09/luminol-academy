import type { Locale } from '@luminol/localization';

export const studyPlanTopic = {
  en: 'Plan a focused study session',
  fr: 'Planifier une séance de révision',
  ar: 'خطط لجلسة مراجعة مركزة',
} as const satisfies Record<Locale, string>;

export const studyPlanDurationLabel = {
  en: 'Choose a session length',
  fr: 'Choisissez la durée de la séance',
  ar: 'اختر مدة الجلسة',
} as const satisfies Record<Locale, string>;

export const studyPlanDurations = {
  10: {
    en: '10 minutes of study',
    fr: '10 minutes de révision',
    ar: '10 دقائق للمراجعة',
  },
  20: {
    en: '20 minutes of study',
    fr: '20 minutes de révision',
    ar: '20 دقيقة للمراجعة',
  },
  40: {
    en: '40 minutes of study',
    fr: '40 minutes de révision',
    ar: '40 دقيقة للمراجعة',
  },
} as const satisfies Record<number, Record<Locale, string>>;
