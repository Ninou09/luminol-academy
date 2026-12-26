import type { PeoplePhoto } from './people-photos';

export const schoolPhotos = {
  'training-hero': {
    src: '/media/schools/training-hero.webp',
    width: 1536,
    height: 1024,
    alt: {
      en: 'A trainer leads a group exercise at Luminol Academy',
      fr: 'Un formateur anime un exercice de groupe à Luminol Academy',
      ar: 'مدرّب يدير تمرينًا جماعيًا في أكاديمية لومينول',
    },
  },
  'training-leadership': {
    src: '/media/schools/training-leadership.webp',
    width: 1448,
    height: 1086,
    alt: {
      en: 'Workshop participants review ideas at a board',
      fr: 'Des participants à un atelier examinent des idées au tableau',
      ar: 'مشاركون في ورشة يراجعون أفكارًا على لوحة',
    },
  },
  'training-communication': {
    src: '/media/schools/training-communication.webp',
    width: 1448,
    height: 1086,
    alt: {
      en: 'Two learners practise a conversation under a trainer’s guidance',
      fr: 'Deux apprenants s’exercent à la conversation avec l’aide d’une formatrice',
      ar: 'متعلّمان يتدرّبان على الحوار بإشراف مدرّبة',
    },
  },
} as const satisfies Record<string, PeoplePhoto>;
