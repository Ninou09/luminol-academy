import { illustrativePhotoCredit, type PeoplePhoto } from './people-photos';

export const founderPhotoCredit = {
  source: 'luminol-owner-supplied-founder-photos',
  license: 'Luminol Academy owner-supplied founder photography',
} as const;

export const founderPhotos = {
  window: {
    src: '/media/people/founder-portrait-window.webp',
    width: 1122,
    height: 1402,
    alt: {
      en: 'Kheddaoui Fettouma seated by the window with a notebook',
      fr: 'Kheddaoui Fettouma assise près de la fenêtre avec un carnet',
      ar: 'خداوي فطومة جالسة قرب النافذة وأمامها دفتر',
    },
  },
  milestones: {
    src: '/media/refresh-2026/founder-milestones-moonlight.webp',
    width: 1536,
    height: 1024,
    alt: {
      en: 'Academic books, a plum notebook and brass objects on a desk under a crescent moon',
      fr: 'Des livres, un carnet prune et des objets en laiton sur un bureau sous un croissant de lune',
      ar: 'كتب أكاديمية ودفتر بلون البرقوق وقطع نحاسية على مكتب تحت هلال القمر',
    },
    credit: { ...illustrativePhotoCredit, crop: 'moonlit-desk-center' },
  },
  teaching: {
    src: '/media/refresh-2026/founder-classroom-modest.webp',
    width: 1536,
    height: 1024,
    alt: {
      en: 'A teacher in a lavender headscarf explains a cognitive behavioural therapy diagram to two women',
      fr: 'Une formatrice portant un foulard lavande explique un schéma de thérapie cognitivo-comportementale à deux femmes',
      ar: 'مدرّبة ترتدي حجابًا بلون اللافندر تشرح مخطط العلاج المعرفي السلوكي لامرأتين',
    },
    credit: { ...illustrativePhotoCredit, crop: 'speaker-and-learners' },
  },
  wide: {
    src: '/media/people/founder-portrait-horizontal.webp',
    width: 1672,
    height: 941,
    alt: {
      en: 'Kheddaoui Fettouma holding a notebook by the bookshelves',
      fr: 'Kheddaoui Fettouma tient un carnet devant la bibliothèque',
      ar: 'خداوي فطومة تحمل دفترًا بجوار رفوف الكتب',
    },
  },
  vertical: {
    src: '/media/people/founder-portrait-vertical.webp',
    width: 752,
    height: 940,
    alt: {
      en: 'Kheddaoui Fettouma holding a notebook by the bookshelves',
      fr: 'Kheddaoui Fettouma tient un carnet devant la bibliothèque',
      ar: 'خداوي فطومة تحمل دفترًا بجوار رفوف الكتب',
    },
  },
  academy: {
    src: '/media/people/founder-academy-portrait.webp',
    width: 1672,
    height: 941,
    alt: {
      en: 'Kheddaoui Fettouma standing in a lavender and plum interior',
      fr: 'Kheddaoui Fettouma debout dans un intérieur aux tons lavande et prune',
      ar: 'خداوي فطومة تقف في غرفة بدرجات اللافندر والبرقوق',
    },
  },
} satisfies Record<string, PeoplePhoto>;
