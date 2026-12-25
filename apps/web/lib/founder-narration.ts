import type { Locale } from '@luminol/localization';
import { founderCopy } from './founder';

/** Owner-approved TTSMaker recordings, served locally with no runtime speech API. */
const arabic = `${founderCopy.ar.intro} ${founderCopy.ar.careerBody}`
  .replace('عام 2019 لتجمع', 'عام 2019، لتجمع')
  .replace('التدريب المهني', 'التكوين المهني')
  .replace('التدريب الميداني', 'التربصات الميدانية');

export const founderNarration = {
  en: {
    file: '/media/founder/founder-biography-en.mp3',
    transcript: `${founderCopy.en.intro} ${founderCopy.en.careerBody}`,
  },
  fr: {
    file: '/media/founder/founder-biography-fr.mp3',
    transcript: `${founderCopy.fr.intro} ${founderCopy.fr.careerBody}`,
  },
  ar: {
    file: '/media/founder/founder-biography-ar.mp3',
    transcript: arabic,
  },
} satisfies Record<Locale, { file: string; transcript: string }>;
