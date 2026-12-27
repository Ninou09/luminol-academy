import type { Locale } from '@luminol/localization';

// Owner-approved editorial images, sized for the measured gaps in the existing
// course layouts. These are staged educational scenes, not documentary photos.
type SupplementalPhoto = {
  src: string;
  width: number;
  height: number;
  alt: Record<Locale, string>;
};

function photo(
  key: string,
  width: number,
  height: number,
  en: string,
  fr: string,
  ar: string,
): SupplementalPhoto {
  return {
    src: `/media/programmes/supplemental/${key}.webp`,
    width,
    height,
    alt: { en, fr, ar },
  };
}

const photos: Readonly<Record<string, SupplementalPhoto>> = {
  'acceptance-commitment-therapy-act': photo(
    'act',
    1774,
    887,
    'A reflection notebook titled Values and Small Step beside a compass',
    'Un carnet de réflexion intitulé Valeurs et Petit pas, près d’une boussole',
    'دفتر للتأمل بعنوان القيم والخطوة الصغيرة بجوار بوصلة',
  ),
  'cbt-techniques-course': photo(
    'cbt',
    2172,
    724,
    'Study materials with a simple thought, feeling and action diagram',
    'Supports pédagogiques avec un schéma pensée, émotion et action',
    'مواد دراسية مع مخطط بسيط للفكرة والشعور والفعل',
  ),
  'eft-training-course': photo(
    'eft',
    1774,
    887,
    'Two adult learners reviewing a hand gesture beside an EFT workbook',
    'Deux apprenantes observent un geste de la main près d’un cahier EFT',
    'متدرّبتان تراجعان حركة باليد بجوار كراس EFT',
  ),
  'marriage-counseling-course': photo(
    'couple',
    2164,
    727,
    'Two adults take notes beside listening, reflecting and clarifying cards',
    'Deux adultes prennent des notes près de cartes écouter, reformuler et clarifier',
    'بالغان يدوّنان ملاحظات بجوار بطاقات الإصغاء وإعادة الصياغة والاستيضاح',
  ),
  'family-counselor-course': photo(
    'family',
    1672,
    941,
    'Adult learners arrange study cards together at a table',
    'Des adultes organisent ensemble des cartes pédagogiques autour d’une table',
    'متدرّبون بالغون يرتّبون بطاقات تعليمية معًا حول طاولة',
  ),
  'schema-therapy-course': photo(
    'schema',
    2060,
    763,
    'Three study cards labelled trigger, schema and response on an open notebook',
    'Trois cartes déclencheur, schéma et réponse sur un carnet ouvert',
    'ثلاث بطاقات بعنوان المحفّز والمخطط والاستجابة فوق دفتر مفتوح',
  ),
  'learning-difficulties-course': photo(
    'learning',
    2060,
    763,
    'A child and an adult match wooden shapes to outlines on a worksheet',
    'Un enfant et une adulte associent des formes en bois à leurs contours sur une fiche',
    'طفل وبالغة يطابقان أشكالًا خشبية مع حدودها على ورقة تدريب',
  ),
  'effective-parenting-program': photo(
    'parenting',
    2172,
    724,
    'A parent and child review cards showing familiar daily routines',
    'Un parent et un enfant découvrent des cartes de routines quotidiennes',
    'والدة وطفل يراجعان بطاقات الأنشطة اليومية',
  ),
};

export function getProgrammeSupplementalPhoto(
  slug: string,
): SupplementalPhoto | undefined {
  return photos[slug];
}

export const supplementalProgrammePhotoCredit = {
  source: 'Luminol Academy owner-approved AI-assisted educational photography',
  license: 'Luminol Academy commissioned editorial image',
  crop: 'responsive-panorama',
} as const;

// Additional ACT audience image for the published-detail view.
export function getActAudiencePhoto(): SupplementalPhoto {
  return photo(
    'act-audience',
    1942,
    809,
    'Three adults discuss values and action around a study table',
    'Trois adultes discutent des valeurs et de l’action autour d’une table d’étude',
    'ثلاثة بالغين يناقشون القيم والعمل حول طاولة دراسية',
  );
}
