import type { PeoplePhoto } from './people-photos';
import { getProgrammeVisual } from './programme-visuals';

// Owner-approved conceptual catalogue covers, distinct from the course galleries.
const descriptions = {
  act: [
    'ACT values workbook and compass',
    'Cahier des valeurs ACT et boussole',
    'دفتر القيم في العلاج بالتقبل والالتزام وبوصلة',
  ],
  cbt: [
    'CBT worksheet linking thoughts, emotions and behaviour',
    'Fiche TCC reliant pensées, émotions et comportements',
    'ورقة علاج معرفي سلوكي تربط الأفكار والمشاعر والسلوك',
  ],
  eft: [
    'Woman demonstrating a tapping gesture',
    'Femme montrant un geste de tapotement',
    'امرأة تعرض حركة النقر',
  ],
  marriage: [
    'Couple in an attentive conversation',
    'Couple en conversation attentive',
    'زوجان في حوار هادئ',
  ],
  family: [
    'Parents and child looking at a drawing together',
    'Parents et enfant regardant ensemble un dessin',
    'والدان وطفلة يشاهدون رسماً معاً',
  ],
  schema: [
    'Schema therapy book and learning cards',
    'Livre de thérapie des schémas et cartes pédagogiques',
    'كتاب علاج المخططات وبطاقات تعليمية',
  ],
  'learning-difficulties': [
    'Child arranging letters with learning materials',
    'Enfant disposant des lettres avec du matériel pédagogique',
    'طفل يرتب حروفاً بجانب وسائل تعليمية',
  ],
  child: [
    'Child drawing with coloured pencils and wooden figures',
    'Enfant dessinant avec des crayons de couleur et des figurines en bois',
    'طفلة ترسم بأقلام ملونة مع مجسمات خشبية',
  ],
  parenting: [
    'Parent and child assembling a wooden puzzle',
    'Parent et enfant assemblant un puzzle en bois',
    'أم وطفل يركبان لعبة خشبية',
  ],
  'parents-teachers': [
    'Adults reviewing a home and school learning support plan',
    'Adultes consultant un plan de soutien à la maison et à l’école',
    'بالغان يراجعان خطة دعم التعلم في المنزل والمدرسة',
  ],
  'self-hypnosis': [
    'Self-hypnosis workbook next to a quiet armchair',
    'Cahier d’auto-hypnose près d’un fauteuil',
    'دفتر التنويم الذاتي بجانب كرسي هادئ',
  ],
  'short-term': [
    'Brief therapies handbook, clock and learning notes',
    'Manuel de thérapies brèves, horloge et notes pédagogiques',
    'دليل العلاجات القصيرة وساعة وملاحظات تعليمية',
  ],
} as const;

export function getProgrammeCatalogueCover(slug: string):
  | (PeoplePhoto & {
      theme: string;
    })
  | undefined {
  const visual = getProgrammeVisual(
    slug === 'act-therapy-techniques-course'
      ? 'acceptance-commitment-therapy-act'
      : slug,
  );
  if (!visual) return undefined;
  const [en, fr, ar] = descriptions[visual.key];
  return {
    src: `/media/programmes/catalogue/${visual.key}.webp`,
    width: 1448,
    height: 1086,
    theme: visual.theme,
    alt: { en, fr, ar },
    credit: {
      source: 'luminol-owner-approved-catalogue-2026-12-26',
      license: 'Luminol Academy commissioned conceptual image (AI-assisted)',
      label: {
        en: 'Programme cover',
        fr: 'Couverture du programme',
        ar: 'غلاف البرنامج',
      },
      crop: 'center-center',
    },
  };
}
