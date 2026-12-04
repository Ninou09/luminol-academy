import type { Locale } from '@luminol/localization';

import type { PeoplePhoto } from './people-photos';

export const academyArchiveLabel = {
  en: 'Luminol Academy archive',
  fr: 'Archives de Luminol Academy',
  ar: 'أرشيف أكاديمية لومينول',
} as const;

function archivePhoto(
  slug: string,
  file: string,
  width: number,
  height: number,
  crop: string,
  alt: Record<Locale, string>,
): PeoplePhoto {
  return {
    src: `/media/academy-archive/${slug}.webp`,
    width,
    height,
    alt,
    credit: {
      source: `Luminol Academy / Downloads.rar / ${file}`,
      license: 'Supplied by Luminol Academy for publication on its website',
      label: academyArchiveLabel,
      crop,
    },
  };
}

export const academyArchive = {
  seminar: archivePhoto(
    'seminar-room',
    'photo_5228901647143085808_y.jpg',
    960,
    541,
    'full-frame',
    {
      en: 'A trainer addresses an audience seated at round tables during a seminar',
      fr: 'Une formatrice s’adresse aux personnes assises autour de tables rondes pendant un séminaire',
      ar: 'مدرّبة تتحدث إلى الحضور الجالسين حول طاولات مستديرة خلال ندوة',
    },
  ),
  classroom: archivePhoto(
    'classroom-participants',
    'photo_5228901647143085827_w.jpg',
    1200,
    725,
    'wide-classroom',
    {
      en: 'Learners take notes while an instructor presents at the front of the room',
      fr: 'Des participants prennent des notes pendant qu’une formatrice présente devant la salle',
      ar: 'متعلّمون يدوّنون ملاحظات أثناء عرض المدرّبة أمام القاعة',
    },
  ),
  founder: archivePhoto(
    'fettouma-portrait',
    'photo_5228901647143085819_y.jpg',
    720,
    863,
    'portrait',
    {
      en: 'Kheddaoui Fettouma wearing a lilac headscarf',
      fr: 'Kheddaoui Fettouma porte un foulard lilas',
      ar: 'خداوي فطومة ترتدي حجابًا بلون بنفسجي فاتح',
    },
  ),
  founderTeaching: archivePhoto(
    'child-psychology-lesson',
    'photo_5228901647143085828_w.jpg',
    504,
    567,
    'right-panel',
    {
      en: 'Kheddaoui Fettouma teaches a child psychology session at a whiteboard',
      fr: 'Kheddaoui Fettouma anime une séance de psychologie de l’enfant devant un tableau',
      ar: 'خداوي فطومة تقدّم حصة في علم نفس الطفل أمام السبورة',
    },
  ),
  drawing: archivePhoto(
    'child-psychology-illustration',
    'photo_5228901647143085809_w.jpg',
    760,
    1012,
    'full-frame',
    {
      en: 'An illustration of an adult and child at a small activity table',
      fr: 'Dessin d’une adulte et d’une enfant autour d’une petite table d’activités',
      ar: 'رسم لامرأة وطفلة حول طاولة أنشطة صغيرة',
    },
  ),
  patterns: archivePhoto(
    'pattern-workshop',
    'photo_5228901647143085822_w.jpg',
    700,
    670,
    'top-left-panel',
    {
      en: 'Hands complete a blue grid pattern on a worksheet',
      fr: 'Des mains complètent une grille bleue sur une fiche d’exercice',
      ar: 'يدان تُكملان نمط مربعات زرقاء على ورقة تمرين',
    },
  ),
  shapes: archivePhoto(
    'shape-worksheet',
    'photo_5228901647143085822_w.jpg',
    700,
    710,
    'top-right-panel',
    {
      en: 'An activity sheet arranged in rows of coloured shapes',
      fr: 'Une fiche d’activité composée de rangées de formes colorées',
      ar: 'ورقة نشاط عليها صفوف من الأشكال الملوّنة',
    },
  ),
  paints: archivePhoto(
    'painting-materials',
    'photo_5228901647143085824_w.jpg',
    700,
    656,
    'top-left-panel',
    {
      en: 'Watercolours and an outline drawing on a workshop table',
      fr: 'Des aquarelles et un dessin au trait sur une table d’atelier',
      ar: 'ألوان مائية ورسم خطّي على طاولة ورشة',
    },
  ),
  painting: archivePhoto(
    'painting-in-progress',
    'photo_5228901647143085824_w.jpg',
    700,
    618,
    'top-right-panel',
    {
      en: 'A participant works on a colourful painting during an activity',
      fr: 'Une personne réalise une peinture colorée pendant une activité',
      ar: 'مشارك يعمل على لوحة ملوّنة أثناء نشاط',
    },
  ),
  certificateGroup: archivePhoto(
    'certificate-group',
    'photo_5228901647143085826_y.jpg',
    3840,
    3626,
    'top-left-panel',
    {
      en: 'A group holds up their certificates at Luminol Academy',
      fr: 'Un groupe présente ses certificats à Luminol Academy',
      ar: 'مجموعة تعرض شهاداتها في أكاديمية لومينول',
    },
  ),
  certificateHandover: archivePhoto(
    'certificate-handover',
    'photo_5228901647143085826_y.jpg',
    3140,
    3840,
    'top-right-panel',
    {
      en: 'Two people hold a certificate in front of a Luminol Academy banner',
      fr: 'Deux personnes tiennent un certificat devant une bannière de Luminol Academy',
      ar: 'شخصان يحملان شهادة أمام لافتة أكاديمية لومينول',
    },
  ),
  ceremony: archivePhoto(
    'recognition-ceremony',
    'photo_5228901647143085825_y.jpg',
    3840,
    2872,
    'full-frame',
    {
      en: 'A woman receives a presentation folder on stage during a ceremony',
      fr: 'Une femme reçoit une pochette sur scène lors d’une cérémonie',
      ar: 'امرأة تتسلّم ملفًا على المنصة خلال حفل',
    },
  ),
};
