import { academyArchive } from './academy-archive';
import type { PeoplePhoto } from './people-photos';

function homePhoto(
  name: string,
  aspect: 'wide' | 'card',
  alt: PeoplePhoto['alt'],
): PeoplePhoto {
  return {
    src: `/media/home/${name}.webp`,
    width: aspect === 'wide' ? 1672 : 1448,
    height: aspect === 'wide' ? 941 : 1086,
    alt,
  };
}

export const homePhotos = {
  seminar: {
    ...academyArchive.seminar,
    src: '/media/home/seminar-hd.webp',
    width: 1920,
    height: 1082,
  } satisfies PeoplePhoto,
  workshopTable: homePhoto('slider-workshop-table', 'wide', {
    en: 'Workshop folders and a pencil on a sunlit table',
    fr: 'Des dossiers d’atelier et un crayon sur une table éclairée par le soleil',
    ar: 'ملفات ورشة وقلم رصاص على طاولة تضيئها الشمس',
  }),
  classroom: homePhoto('slider-classroom', 'wide', {
    en: 'Rows of desks in an empty classroom lit by tall windows',
    fr: 'Des rangées de tables dans une salle de cours vide éclairée par de grandes fenêtres',
    ar: 'صفوف من الطاولات في قاعة دراسية خالية تضيئها نوافذ عالية',
  }),
  schools: {
    psychology: homePhoto('school-psychology', 'card', {
      en: 'Chalk symbols for thoughts, feelings and actions on a blackboard',
      fr: 'Des symboles tracés à la craie pour les pensées, les émotions et les actions',
      ar: 'رموز مرسومة بالطباشير على السبورة للأفكار والمشاعر والأفعال',
    }),
    languages: homePhoto('school-languages', 'card', {
      en: 'Algerian, French and British flags beside a workbook and headphones',
      fr: 'Les drapeaux algérien, français et britannique près d’un cahier et d’un casque audio',
      ar: 'أعلام الجزائر وفرنسا والمملكة المتحدة بجوار كراس تمارين وسماعات',
    }),
    training: homePhoto('school-professional-training', 'card', {
      en: 'Laptop, calculator and printed chart ready for a practical workshop',
      fr: 'Un ordinateur, une calculatrice et un graphique pour un atelier pratique',
      ar: 'حاسوب محمول وآلة حاسبة ورسم بياني مطبوع لورشة تطبيقية',
    }),
  },
  act: homePhoto('act-values-exercise', 'card', {
    en: 'A hand-drawn values compass and a blank card for an ACT exercise',
    fr: 'Une boussole des valeurs dessinée à la main et une carte vierge pour un exercice ACT',
    ar: 'بوصلة قيم مرسومة باليد وبطاقة فارغة لتمرين العلاج بالتقبّل والالتزام',
  }),
  phoneBoundaries: homePhoto('events-sessions-phone-boundaries', 'wide', {
    en: 'A phone set face down beside a backpack in a living room',
    fr: 'Un téléphone posé face contre un meuble, près d’un sac à dos dans le salon',
    ar: 'هاتف موضوع وشاشته إلى الأسفل بجوار حقيبة ظهر في غرفة الجلوس',
  }),
  breathing: homePhoto('breathe-with-the-light', 'wide', {
    en: 'Soft sunlight passing through a linen curtain',
    fr: 'Une lumière douce traverse un rideau en lin',
    ar: 'ضوء ناعم يمرّ عبر ستارة كتّانية',
  }),
  courtyard: homePhoto('ready-to-grow-with-purpose', 'wide', {
    en: 'Stone steps leading to a sunny courtyard with a potted olive tree',
    fr: 'Des marches en pierre mènent à une cour ensoleillée avec un olivier en pot',
    ar: 'درجات حجرية تقود إلى فناء مشمس فيه شجرة زيتون في أصيص',
  }),
} as const;
