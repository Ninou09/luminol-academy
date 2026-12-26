import type { Locale } from '@luminol/localization';

export type ProgrammePhotoLayout = 'feature' | 'triptych' | 'spread';
export type ProgrammePhotoSlot = 'lead' | 'detail' | 'practice';
type PhotoPosition = 'start' | 'end';

type LocalizedAlt = [en: string, fr: string, ar: string];
type CoursePhotoSet = {
  key: string;
  layout: ProgrammePhotoLayout;
  positions: Record<ProgrammePhotoSlot, PhotoPosition>;
  descriptions: [LocalizedAlt, LocalizedAlt, LocalizedAlt];
};

const editorialSets = {
  'cbt-techniques-course': {
    key: 'cbt',
    layout: 'feature',
    positions: { lead: 'end', detail: 'start', practice: 'end' },
    descriptions: [
      [
        'A facilitator sketches the connection between thoughts, feelings and behaviours on a whiteboard',
        'Une formatrice trace les liens entre pensées, émotions et comportements au tableau',
        'مدرّبة ترسم العلاقة بين الأفكار والمشاعر والسلوكيات على السبورة',
      ],
      [
        'A learner completes a table of situations, thoughts, feelings and actions beside study materials',
        'Une personne complète un tableau de situations, pensées, émotions et actions à côté de supports de formation',
        'متدرّبة تملأ جدول المواقف والأفكار والمشاعر والأفعال بجوار مواد دراسية',
      ],
      [
        'Two adults discuss a structured reflection worksheet at a training table',
        'Deux adultes discutent d’une fiche de réflexion structurée autour d’une table',
        'شخصان بالغان يناقشان ورقة للتفكير المنظّم على طاولة تدريب',
      ],
    ],
  },
  'eft-training-course': {
    key: 'eft',
    layout: 'spread',
    positions: { lead: 'start', detail: 'end', practice: 'start' },
    descriptions: [
      [
        'Two women demonstrate a hand gesture beside an EFT training workbook',
        'Deux femmes montrent un geste de la main près d’un cahier de formation EFT',
        'امرأتان تعرضان حركة باليد بجوار كراس تدريب EFT',
      ],
      [
        'Close-up of hands demonstrating a gesture beside an EFT exercise notebook',
        'Gros plan sur des mains montrant un geste près d’un carnet d’exercices EFT',
        'لقطة قريبة ليدين تعرضان حركة بجوار دفتر تمارين EFT',
      ],
      [
        'Adult learners listen to a facilitator and take notes around a table',
        'Des adultes écoutent une formatrice et prennent des notes autour d’une table',
        'متدرّبون بالغون يصغون إلى مدرّبة ويدوّنون ملاحظات حول طاولة',
      ],
    ],
  },
  'marriage-counseling-course': {
    key: 'marriage',
    layout: 'feature',
    positions: { lead: 'start', detail: 'end', practice: 'end' },
    descriptions: [
      [
        'Three adults demonstrate a conversation in a counselling role-play setting',
        'Trois adultes simulent une conversation dans une mise en situation de conseil',
        'ثلاثة بالغين يحاكون حوارًا في تمرين للإرشاد',
      ],
      [
        'An open communication-skills workbook shows listening, reflecting and clarifying prompts',
        'Un carnet de communication ouvert présente des pistes pour écouter, reformuler et clarifier',
        'كراس مهارات التواصل مفتوح يعرض مهام الإصغاء وإعادة الصياغة والاستيضاح',
      ],
      [
        'Two adults review written communication exercises beside a marriage counselling notebook',
        'Deux adultes relisent des exercices de communication près d’un carnet de conseil conjugal',
        'بالغان يراجعان تمارين تواصل مكتوبة بجوار دفتر للإرشاد الزوجي',
      ],
    ],
  },
  'family-counselor-course': {
    key: 'family',
    layout: 'spread',
    positions: { lead: 'end', detail: 'start', practice: 'start' },
    descriptions: [
      [
        'Four adults sit together in a simulated family counselling discussion',
        'Quatre adultes participent à une discussion simulée de conseil familial',
        'أربعة بالغين يجلسون معًا في حوار إرشادي أسري تمثيلي',
      ],
      [
        'A hand sketches an example family genogram beside a family systems notebook',
        'Une main dessine un exemple de génogramme familial à côté d’un carnet sur les systèmes familiaux',
        'يد ترسم مثالًا لمخطط العلاقات الأسرية بجوار دفتر النظم الأسرية',
      ],
      [
        'Adults discuss family roles, boundaries and communication using a shared worksheet',
        'Des adultes échangent sur les rôles, les limites et la communication à partir d’une fiche commune',
        'بالغون يناقشون الأدوار والحدود والتواصل داخل الأسرة باستخدام ورقة مشتركة',
      ],
    ],
  },
  'schema-therapy-course': {
    key: 'schema',
    layout: 'triptych',
    positions: { lead: 'start', detail: 'end', practice: 'start' },
    descriptions: [
      [
        'Open schema therapy notebooks show study notes and a structured example',
        'Des cahiers de thérapie des schémas ouverts présentent des notes et un exemple structuré',
        'دفاتر مفتوحة للعلاج بالمخططات تعرض ملاحظات دراسية ومثالًا منظّمًا',
      ],
      [
        'Two adults discuss labelled schema-mode cards and a diagram on a table',
        'Deux adultes discutent de cartes de modes de schémas et d’un diagramme sur la table',
        'بالغان يناقشان بطاقات لأوضاع المخططات ورسمًا توضيحيًا على طاولة',
      ],
      [
        'A learner writes in a table of triggers, schemas and coping responses',
        'Une personne écrit dans un tableau des déclencheurs, schémas et réponses d’adaptation',
        'متدرّبة تكتب في جدول المحفّزات والمخططات واستجابات التكيّف',
      ],
    ],
  },
  'learning-difficulties-course': {
    key: 'learning',
    layout: 'feature',
    positions: { lead: 'end', detail: 'end', practice: 'start' },
    descriptions: [
      [
        'A child and an adult arrange colourful shape cards at a learning table',
        'Un enfant et une adulte disposent des cartes de formes colorées à une table pédagogique',
        'طفل وبالغة يرتّبان بطاقات أشكال ملوّنة على طاولة تعليمية',
      ],
      [
        'Colour blocks, pencils and a letter-and-number matching worksheet on a desk',
        'Des cubes colorés, des crayons et une fiche d’association de lettres et chiffres sur un bureau',
        'مكعّبات ملوّنة وأقلام وورقة مطابقة للحروف والأرقام على طاولة',
      ],
      [
        'Two adults review a table for recording tasks, support and observations',
        'Deux adultes examinent un tableau de tâches, d’accompagnement et d’observations',
        'بالغان يراجعان جدولًا للمهام والدعم والملاحظات',
      ],
    ],
  },
  'child-psychology-diagnosis-intervention': {
    key: 'child',
    layout: 'triptych',
    positions: { lead: 'end', detail: 'start', practice: 'end' },
    descriptions: [
      [
        'An adult watches a child draw with coloured pencils beside a child psychology notebook',
        'Une adulte observe un enfant qui dessine près d’un cahier de psychologie de l’enfant',
        'بالغة تراقب طفلًا يرسم بأقلام ملوّنة بجوار دفتر علم نفس الطفل',
      ],
      [
        'Two children play with colourful blocks and picture cards at a table',
        'Deux enfants jouent avec des cubes colorés et des cartes illustrées autour d’une table',
        'طفلان يلعبان بمكعّبات ملوّنة وبطاقات مصوّرة على طاولة',
      ],
      [
        'A child’s hands arrange picture cards next to pencils and a drawing',
        'Les mains d’un enfant disposent des cartes illustrées près de crayons et d’un dessin',
        'يدا طفل ترتّبان بطاقات مصوّرة بجوار أقلام ورسم',
      ],
    ],
  },
  'acceptance-commitment-therapy-act': {
    key: 'act',
    layout: 'spread',
    positions: { lead: 'start', detail: 'end', practice: 'end' },
    descriptions: [
      [
        'Adult learners gather around a values compass exercise with a facilitator',
        'Des adultes se réunissent autour d’un exercice de boussole des valeurs avec une formatrice',
        'متدرّبون بالغون يجتمعون حول تمرين بوصلة القيم مع مدرّبة',
      ],
      [
        'An ACT notebook and a handwritten study sheet lie beside psychology books',
        'Un carnet ACT et une fiche de notes manuscrites sont posés près de livres de psychologie',
        'دفتر ACT وورقة ملاحظات مكتوبة بجوار كتب علم النفس',
      ],
      [
        'A woman writes personal learning goals in a notebook outdoors',
        'Une femme note des objectifs d’apprentissage dans un carnet en plein air',
        'امرأة تدوّن أهداف التعلّم في دفتر في الهواء الطلق',
      ],
    ],
  },
  'effective-parenting-program': {
    key: 'parenting',
    layout: 'feature',
    positions: { lead: 'start', detail: 'start', practice: 'end' },
    descriptions: [
      [
        'An adult and a child work together on a jigsaw puzzle at home',
        'Une adulte et un enfant assemblent un puzzle à la maison',
        'بالغة وطفل يعملان معًا على تركيب أحجية في المنزل',
      ],
      [
        'An adult listens to a child holding a toy car beside a parenting workbook',
        'Un adulte écoute un enfant tenant une petite voiture près d’un cahier de parentalité',
        'بالغ يصغي إلى طفل يحمل سيارة لعبة بجوار كراس للتربية الوالدية',
      ],
      [
        'A person completes an observation, listening and response worksheet next to a child’s drawing',
        'Une personne remplit une fiche d’observation, d’écoute et de réponse près d’un dessin d’enfant',
        'شخص يملأ ورقة للملاحظة والإصغاء والاستجابة بجوار رسم لطفل',
      ],
    ],
  },
  'learning-difficulties-parents-teachers': {
    key: 'parents-teachers',
    layout: 'triptych',
    positions: { lead: 'end', detail: 'end', practice: 'start' },
    descriptions: [
      [
        'Two adults review a task and support planning worksheet in a classroom',
        'Deux adultes examinent une fiche de planification de tâches et d’accompagnement dans une classe',
        'بالغتان تراجعان ورقة لتخطيط المهام والدعم داخل صف دراسي',
      ],
      [
        'A child and an adult arrange illustrated activity cards beside a tablet',
        'Un enfant et une adulte disposent des cartes d’activités illustrées près d’une tablette',
        'طفل وبالغة يرتّبان بطاقات أنشطة مصوّرة بجوار جهاز لوحي',
      ],
      [
        'A desk displays a parent–teacher notebook, pencils and a read-break-review schedule',
        'Un bureau présente un carnet parents-enseignants, des crayons et un planning lecture-pause-révision',
        'طاولة تعرض دفترًا للأولياء والمعلّمين وأقلامًا وجدولًا للقراءة والاستراحة والمراجعة',
      ],
    ],
  },
  'self-hypnosis': {
    key: 'hypnosis',
    layout: 'feature',
    positions: { lead: 'end', detail: 'start', practice: 'start' },
    descriptions: [
      [
        'A seated adult closes her eyes beside self-hypnosis study materials',
        'Une adulte assise ferme les yeux près de supports d’étude sur l’autohypnose',
        'بالغة تجلس وتغمض عينيها بجوار مواد دراسية عن التنويم الذاتي',
      ],
      [
        'A timer and notebook with notes on attention, relaxation and reflection',
        'Un minuteur et un carnet de notes sur l’attention, la relaxation et la réflexion',
        'مؤقّت ودفتر ملاحظات عن الانتباه والاسترخاء والتأمل',
      ],
      [
        'A facilitator speaks to seated adult learners in a classroom',
        'Une formatrice s’adresse à des adultes assis dans une salle de formation',
        'مدرّبة تتحدث إلى متدرّبين بالغين جالسين في قاعة',
      ],
    ],
  },
  'short-term-therapies': {
    key: 'short',
    layout: 'spread',
    positions: { lead: 'start', detail: 'start', practice: 'end' },
    descriptions: [
      [
        'Two adults discuss ideas and make notes beside a brief therapies workbook',
        'Deux adultes échangent et prennent des notes près d’un cahier sur les thérapies brèves',
        'بالغتان تتبادلان الأفكار وتدوّنان ملاحظات بجوار دفتر عن العلاجات الموجزة',
      ],
      [
        'A learner writes down a goal and next step on a structured worksheet',
        'Une personne note un objectif et une prochaine étape sur une fiche structurée',
        'متدرّبة تدوّن هدفًا وخطوة تالية على ورقة منظّمة',
      ],
      [
        'Adults discuss a goal-setting exercise around a seminar table',
        'Des adultes discutent d’un exercice de définition d’objectifs autour d’une table',
        'بالغون يناقشون تمرينًا لتحديد الأهداف حول طاولة دراسية',
      ],
    ],
  },
} satisfies Record<string, CoursePhotoSet>;

export const programmeEditorialPhotoCredit = {
  source: 'AI-generated editorial learning scenes; owner-approved collection',
  license: 'Luminol Academy site editorial imagery',
  crop: 'original-3:2 / contain',
} as const;

export function getProgrammeEditorialPhotos(slug: string) {
  const set = editorialSets[slug as keyof typeof editorialSets];
  if (!set) return null;
  const slots = ['lead', 'detail', 'practice'] as const;
  return {
    layout: set.layout,
    positions: set.positions,
    photos: set.descriptions.map(([en, fr, ar], index) => ({
      slot: slots[index]!,
      src: `/media/programmes/editorial/${set.key}-0${index + 1}.webp`,
      width: 1536,
      height: 1024,
      alt: { en, fr, ar } satisfies Record<Locale, string>,
    })),
  };
}
