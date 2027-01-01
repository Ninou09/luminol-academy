import type { Locale } from '@luminol/localization';

export const quizTopics = {
  research: {
    en: 'Practice research literacy',
    fr: 'Pratiquer la lecture critique des études',
    ar: 'تدرب على قراءة البحوث نقديًا',
  },
  communication: {
    en: 'Practice professional communication',
    fr: 'Pratiquer la communication professionnelle',
    ar: 'تدرب على التواصل المهني',
  },
  observation: {
    en: 'Practice observation and inference',
    fr: 'Pratiquer observation et interprétation',
    ar: 'تدرب على الملاحظة والاستنتاج',
  },
} as const satisfies Record<string, Record<Locale, string>>;

export const quizChoiceLabels = {
  en: { A: 'Choose option A', B: 'Choose option B' },
  fr: { A: 'Choisir la réponse A', B: 'Choisir la réponse B' },
  ar: { A: 'اختر الإجابة أ', B: 'اختر الإجابة ب' },
} as const satisfies Record<Locale, Record<'A' | 'B', string>>;
