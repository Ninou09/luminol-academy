import type { PeoplePhoto } from './people-photos';

// AI-assisted editorial course imagery.
export const actPagePhotos = {
  hero: {
    src: '/media/brand-series/act-course-hero.webp',
    width: 1672,
    height: 941,
    alt: {
      en: 'An ACT values exercise and psychology handbook in a classroom',
      fr: 'Un exercice sur les valeurs en ACT et un manuel de psychologie dans une salle',
      ar: 'تمرين حول القيم في العلاج بالتقبّل والالتزام وكتاب علم النفس في قاعة',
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
