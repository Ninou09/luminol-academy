import type { Locale } from '@luminol/localization';

/**
 * Atmosphere photographs commissioned for Luminol (AI-assisted). They show
 * no real clients or staff, so they are never named or quoted as such.
 * Provenance stays in data-media-* attributes. Shared school covers identify the same pathway across pages.
 */
export type PeoplePhoto = {
  src: string;
  width: number;
  height: number;
  alt: Record<Locale, string>;
  credit?: {
    source: string;
    license: string;
    label: Record<Locale, string>;
    crop: string;
  };
};

export const illustrativePhotoCredit = {
  source: 'luminol-illustrative-photo',
  label: {
    en: 'AI illustration',
    fr: 'Illustration par IA',
    ar: 'صورة توضيحية بالذكاء الاصطناعي',
  },
  license: 'Luminol Academy commissioned photography (AI-assisted)',
} as const;

/** A decorative internal source does not need a repeated visible credit. Real
 * documented archive and external credits are retained; alt and provenance
 * are never removed. Select by source, not a translated label substring. */
export function photoCreditCaption(
  photo: PeoplePhoto,
  locale: Locale,
): string | null {
  const credit = photo.credit;
  return !credit || credit.source === illustrativePhotoCredit.source
    ? null
    : credit.label[locale];
}

const photo = (
  name: string,
  width: number,
  height: number,
  en: string,
  fr: string,
  ar: string,
): PeoplePhoto => ({
  src: `/media/people/${name}.webp`,
  width,
  height,
  alt: { en, fr, ar },
});

export const editorialPhotos = {
  homework: photo(
    'events-homework',
    1536,
    1024,
    'Adults arrange illustrated cards to plan homework',
    'Des adultes disposent des cartes illustrées pour organiser les devoirs',
    'بالغون يرتّبون بطاقات مصوّرة لتخطيط الواجبات',
  ),
  teamWorkshop: photo(
    'professional-team-workshop',
    1448,
    1086,
    'Three adults plan a project with coloured notes on a table',
    'Trois adultes préparent un projet à l’aide de notes colorées',
    'ثلاثة أشخاص بالغين يخطّطون لمشروع باستخدام ملاحظات ملوّنة على طاولة',
  ),
} as const;

export const peoplePhotos = {
  // Home
  academyLecture: photo(
    'academy-lecture',
    1672,
    941,
    'An instructor explains a diagram on a whiteboard to adult learners',
    'Une formatrice explique un schéma au tableau à des apprenants adultes',
    'مدرّبة تشرح مخططًا على السبورة لمتعلّمين بالغين',
  ),
  // Certificates
  certificatePhoto: photo(
    'certificate-photo',
    1600,
    900,
    'A smiling graduate holds up her certificate with a gold seal',
    'Une diplômée souriante montre son certificat au sceau doré',
    'متخرجة مبتسمة ترفع شهادتها ذات الختم الذهبي',
  ),
  // 404
  page404: photo(
    'page-404',
    1600,
    900,
    'A young man with a map smiles as he finds his way in an old Algiers street',
    'Un jeune homme, carte en main, sourit en retrouvant son chemin dans une ruelle d’Alger',
    'شاب يحمل خريطة يبتسم وهو يجد طريقه في زقاق قديم بالجزائر العاصمة',
  ),
  // Workshop
  workshopParents: photo(
    'workshop-parents',
    1600,
    900,
    'A psychologist leads a calm workshop for mothers and fathers',
    'Une psychologue anime un atelier serein pour des mères et des pères',
    'أخصائية نفسية تدير ورشة هادئة للأمهات والآباء',
  ),
  workshopHomeSupport: photo(
    'workshop-home-support',
    1536,
    1024,
    'A mother listens gently to her teenage son at home',
    'Une mère écoute doucement son fils adolescent à la maison',
    'أم تصغي بلطف إلى ابنها المراهق في المنزل',
  ),
  // School heroes
  therapyFamily: photo(
    'therapy-family',
    1536,
    1024,
    'A psychologist sketches a family map while parents and a teenager talk',
    'Une psychologue dessine une carte familiale pendant que parents et adolescent échangent',
    'أخصائية نفسية ترسم خريطة الأسرة بينما يتحدث الوالدان والمراهق',
  ),
  trainingWorkshop: photo(
    'training-workshop',
    1122,
    1402,
    'A facilitator coaches a small group during a professional skills workshop',
    'Une animatrice accompagne un petit groupe lors d’un atelier de compétences',
    'ميسّرة تدرّب مجموعة صغيرة خلال ورشة مهارات مهنية',
  ),
} as const satisfies Record<string, PeoplePhoto>;

/** One distinct photo per default programme card, per school, in order. */
export const programmePhotos: Record<
  'psychology' | 'languages' | 'training',
  PeoplePhoto[]
> = {
  psychology: [
    photo(
      'therapy-online',
      1600,
      900,
      'A psychologist holds an online consultation from a calm office',
      'Une psychologue mène une consultation en ligne depuis un bureau serein',
      'أخصائية نفسية تجري استشارة عبر الإنترنت من مكتب هادئ',
    ),
    photo(
      'therapy-child-play',
      1536,
      1024,
      'A psychologist plays and draws with a young child while a parent watches',
      'Une psychologue joue et dessine avec un enfant sous le regard d’un parent',
      'أخصائية نفسية تلعب وترسم مع طفل صغير بينما يراقب أحد الوالدين',
    ),
    photo(
      'therapy-art',
      1122,
      1402,
      'An art therapy session with watercolours and a psychologist taking notes',
      'Une séance d’art-thérapie à l’aquarelle avec une psychologue qui prend des notes',
      'جلسة علاج بالفن بالألوان المائية مع أخصائية نفسية تدوّن ملاحظاتها',
    ),
    photo(
      'therapy-group',
      1600,
      900,
      'A supportive group session led by a psychologist',
      'Une séance de groupe bienveillante animée par une psychologue',
      'جلسة دعم جماعية تديرها أخصائية نفسية',
    ),
  ],
  languages: [
    photo(
      'languages-speaking-club',
      1600,
      900,
      'Learners discuss around a table at a language speaking club',
      'Des apprenants échangent autour d’une table lors d’un club de conversation',
      'متعلمون يتحاورون حول طاولة في نادي محادثة',
    ),
    photo(
      'academy-notes',
      1122,
      1402,
      'A learner fills her notebook with colourful study notes',
      'Une apprenante remplit son carnet de notes colorées',
      'متعلمة تملأ دفترها بملاحظات دراسية ملوّنة',
    ),
    photo(
      'live-learning-together',
      1122,
      1402,
      'A mentor and a student smile over shared notes',
      'Une mentore et une étudiante sourient en partageant leurs notes',
      'مرشدة وطالبة تبتسمان فوق ملاحظات مشتركة',
    ),
    photo(
      'live-confident-speaker',
      1122,
      1402,
      'A young woman speaks confidently to a small group',
      'Une jeune femme s’exprime avec assurance devant un petit groupe',
      'شابة تتحدث بثقة أمام مجموعة صغيرة',
    ),
  ],
  training: [
    photo(
      'live-leader-coaching',
      1122,
      1402,
      'An experienced coach mentors a young professional over coffee',
      'Un coach expérimenté accompagne une jeune professionnelle autour d’un café',
      'مدرب خبير يوجّه شابة مهنية أثناء احتساء القهوة',
    ),
    photo(
      'training-coaching',
      1536,
      1024,
      'A one-to-one coaching session with a goal ladder in a notebook',
      'Une séance de coaching individuelle avec une échelle d’objectifs dans un carnet',
      'جلسة تدريب فردية مع سلّم أهداف في دفتر',
    ),
    photo(
      'academy-online-course',
      1600,
      900,
      'A learner follows an online course and takes notes at home',
      'Une apprenante suit un cours en ligne et prend des notes chez elle',
      'متعلمة تتابع دورة عبر الإنترنت وتدوّن ملاحظاتها في المنزل',
    ),
    photo(
      'live-team-win',
      1600,
      900,
      'A team celebrates a successful idea in a bright office',
      'Une équipe célèbre une idée réussie dans un bureau lumineux',
      'فريق يحتفل بفكرة ناجحة في مكتب مضيء',
    ),
  ],
};

/** Contact "Explore before you enquire": one living photo per school. */
export const pathPhotos: Record<
  'psychology' | 'languages' | 'training',
  PeoplePhoto
> = {
  psychology: photo(
    'path-psychology',
    1600,
    900,
    'A psychologist and a client talk calmly in a bright consultation room',
    'Une psychologue et un client échangent calmement dans un cabinet lumineux',
    'أخصائية نفسية وعميل يتحدثان بهدوء في غرفة استشارة مضيئة',
  ),
  languages: photo(
    'path-languages',
    1600,
    900,
    'Two learners laugh while practising a language on a video call',
    'Deux apprenants rient en pratiquant une langue lors d’un appel vidéo',
    'متعلمان يضحكان أثناء التدرّب على لغة في مكالمة فيديو',
  ),
  training: photo(
    'path-training',
    1600,
    900,
    'Professionals plan a project together around a meeting table',
    'Des professionnels planifient un projet autour d’une table de réunion',
    'مهنيون يخططون لمشروع معًا حول طاولة اجتماع',
  ),
};

/** Consultations page. */
export const consultationPhotos = {
  learning: photo(
    'cons-learning-blida',
    1448,
    1086,
    'A teenager chooses an illustrated card during a family consultation',
    'Un adolescent choisit une carte illustrée pendant une consultation familiale',
    'مراهق يختار بطاقة مصوّرة خلال استشارة أسرية',
  ),
} as const satisfies Record<string, PeoplePhoto>;

/** About page gallery. */
export const aboutPhotos = {
  event: photo(
    'about-event-blida',
    1448,
    1086,
    'A participant asks a question during a workshop in Blida',
    'Une participante pose une question pendant un atelier à Blida',
    'مشاركة تطرح سؤالًا خلال ورشة في البليدة',
  ),
  family: photo(
    'about-family',
    720,
    405,
    'An adult and a child draw together at a small table',
    'Une adulte et un enfant dessinent ensemble à une petite table',
    'شخص بالغ وطفل يرسمان معًا على طاولة صغيرة',
  ),
} as const satisfies Record<string, PeoplePhoto>;

/** Distinct moments: one per page section, no repeats. */
export const momentPhotos = {
  artTherapyHands: photo(
    'art-therapy-hands',
    1600,
    900,
    'A child and an adult paint together with watercolours',
    'Un enfant et un adulte peignent ensemble à l’aquarelle',
    'طفل وشخص بالغ يرسمان معًا بالألوان المائية',
  ),
  onlineCourseFlatlay: photo(
    'online-course-flatlay',
    1536,
    1024,
    'A desk at night with a video lesson, handwritten notes and mint tea',
    'Un bureau le soir avec une leçon vidéo, des notes manuscrites et un thé à la menthe',
    'مكتب ليلًا عليه درس مرئي وملاحظات مكتوبة بخط اليد وشاي بالنعناع',
  ),
} as const satisfies Record<string, PeoplePhoto>;

/** Events, blog and school audience photos. */
export const extraPhotos = {
  parenting: photo(
    'parenting-article',
    1672,
    941,
    'A father and his teenage son prepare food side by side',
    'Un père et son fils adolescent préparent à manger côte à côte',
    'أب وابنه المراهق يحضّران الطعام جنبًا إلى جنب',
  ),
  childHands: photo(
    'child-anxiety-hands',
    1600,
    900,
    'A small child’s hand holds an adult’s finger — a first gesture of trust',
    'La petite main d’un enfant serre le doigt d’un adulte — un premier geste de confiance',
    'يد طفل صغيرة تمسك بإصبع شخص بالغ — أول إشارة ثقة',
  ),
  certificateSeal: photo(
    'certificate-seal',
    1672,
    941,
    'An open certificate folder lies on a wooden desk by a window',
    'Un porte-certificat ouvert est posé sur un bureau en bois près d’une fenêtre',
    'ملف شهادة مفتوح على مكتب خشبي قرب نافذة',
  ),
} as const satisfies Record<string, PeoplePhoto>;

/** Illustrations approved for the school cards on Home and the school index. */
export const homeSchoolPhotos: Record<
  'psychology' | 'languages' | 'training',
  PeoplePhoto
> = {
  psychology: photo(
    'school-psychology',
    1448,
    1086,
    'A psychology instructor explains a diagram to a small group',
    'Une formatrice en psychologie explique un schéma à un petit groupe',
    'مدرّبة في علم النفس تشرح مخططًا لمجموعة صغيرة',
  ),
  languages: photo(
    'conversation-class',
    1536,
    1024,
    'A learner speaks while the teacher listens beside a whiteboard',
    'Une participante prend la parole devant le formateur près du tableau',
    'متعلّمة تتحدّث والمدرّس يصغي إليها بجانب السبورة',
  ),
  training: photo(
    'office-class',
    1536,
    1024,
    'Two adults review a spreadsheet during a computer workshop',
    'Deux adultes examinent un tableur lors d’un atelier informatique',
    'مشاركان يراجعان جدول بيانات في ورشة للإعلام الآلي',
  ),
};
export const studyCircles = photo(
  'study-circles',
  1536,
  1024,
  'Three circles drawn in a notebook beside a blue pen',
  'Trois cercles dessinés dans un cahier à côté d’un stylo bleu',
  'ثلاث دوائر مرسومة في دفتر بجانب قلم أزرق',
);
export const newEditorialPhotos = {
  shelving: photo(
    'about-library-shelving',
    1672,
    941,
    'Two people arrange books on a shelf',
    'Deux personnes rangent des livres sur une étagère',
    'شخصان يرتّبان الكتب على رف',
  ),
  classroomMorning: photo(
    'about-window-preparation',
    1672,
    941,
    'A facilitator opens a classroom curtain while holding a book',
    'Une animatrice ouvre un rideau de la salle de cours, un livre à la main',
    'مدرّبة تفتح ستارة القاعة وهي تحمل كتابًا',
  ),
  teenConversation: photo(
    'journal-teen-communication',
    1774,
    887,
    'A teenager and an adult repair a bicycle together',
    'Un adolescent et un adulte réparent un vélo ensemble',
    'مراهق وشخص بالغ يصلحان دراجة معًا',
  ),
  actExercise: photo(
    'act-values-exercise',
    1448,
    1086,
    'A participant holds up a card during a classroom exercise',
    'Un participant montre une carte pendant un exercice en salle de cours',
    'مشارك يرفع بطاقة أثناء تمرين في قاعة دراسية',
  ),
};
