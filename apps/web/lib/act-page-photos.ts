import type { PeoplePhoto } from './people-photos';

// AI-assisted editorial course imagery.
export const actPagePhotos = {
  hero: {
    src: '/media/brand-series/act-course-books.webp',
    width: 1672,
    height: 941,
    alt: {
      en: 'An educator presents an ACT book in a psychology classroom',
      fr: 'Une formatrice présente un livre sur l’ACT dans une salle de psychologie',
      ar: 'مدرّبة تعرض كتابًا عن العلاج بالتقبّل والالتزام في قاعة علم النفس',
    },
  },
  flexibility: {
    src: '/media/brand-series/act-flexibility.webp',
    width: 1536,
    height: 1024,
    alt: {
      en: 'An ACT workbook and psychology materials on a classroom desk',
      fr: 'Un cahier ACT et des supports de psychologie sur une table de classe',
      ar: 'كراس للعلاج بالتقبّل والالتزام ومواد علم النفس على طاولة في قاعة',
    },
  },
} satisfies Record<string, PeoplePhoto>;
