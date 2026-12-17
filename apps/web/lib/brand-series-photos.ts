import type { PeoplePhoto } from './people-photos';

// AI-assisted editorial scenes prepared for Luminol Academy.
const photo = (
  name: string,
  en: string,
  fr: string,
  ar: string,
): PeoplePhoto => ({
  src: `/media/brand-series/${name}.webp`,
  width: 1536,
  height: 1024,
  alt: { en, fr, ar },
});

export const brandSeries = {
  mission: photo(
    'about-mission',
    'Adult learners study with a teacher',
    'Des adultes étudient avec une formatrice',
    'متعلّمون بالغون يدرسون مع مدرّبة',
  ),
  vision: photo(
    'about-vision',
    'Materials representing the academy’s learning pathways',
    'Des supports représentant les parcours de l’académie',
    'مواد تمثّل مسارات التعلّم في الأكاديمية',
  ),
  growth: photo(
    'about-growth',
    'A desk prepared for planning a learning journey',
    'Un bureau préparé pour planifier un parcours de formation',
    'مكتب مهيّأ لتخطيط مسار تعلّم',
  ),
  share: photo(
    'approach-share',
    'A learner discusses a goal with the academy team',
    'Une apprenante présente un objectif à l’équipe',
    'متعلّمة تناقش هدفها مع فريق الأكاديمية',
  ),
  listen: photo(
    'approach-listen',
    'An academy team member listens to a learner',
    'Une personne de l’équipe écoute un visiteur',
    'عضوة من فريق الأكاديمية تصغي إلى زائر',
  ),
  pathway: photo(
    'approach-pathway',
    'A learning pathway and workbook on a desk',
    'Un parcours de formation et un cahier sur un bureau',
    'مسار تعلّم وكراس على مكتب',
  ),
  practice: photo(
    'approach-practice',
    'Learners work together on a practical exercise',
    'Des apprenants travaillent ensemble sur un exercice',
    'متعلّمون يعملون معًا على تمرين عملي',
  ),
  progress: photo(
    'approach-progress-v3',
    'Completed exercises and a progress plan on a classroom desk',
    'Des exercices terminés et un plan de progression sur une table de classe',
    'تمارين مكتملة وخطة للتقدّم على طاولة في قاعة',
  ),
  online: photo(
    'event-online',
    'A desk prepared for an online workshop',
    'Un bureau préparé pour un atelier en ligne',
    'مكتب مهيّأ لورشة عبر الإنترنت',
  ),
  inperson: photo(
    'event-inperson',
    'Adults take part in an in-person workshop',
    'Des adultes participent à un atelier en présentiel',
    'بالغون يشاركون في ورشة حضورية',
  ),
  reading: photo(
    'library-reading',
    'Psychology books and learning materials on a desk',
    'Des livres de psychologie et supports d’apprentissage sur un bureau',
    'كتب علم النفس ومواد تعليمية على مكتب',
  ),
  clinical: photo(
    'library-clinical',
    'A brain model and psychology reference materials',
    'Un modèle de cerveau et des ouvrages de psychologie',
    'نموذج للدماغ ومراجع في علم النفس',
  ),
  learning: photo(
    'library-learning',
    'A psychology workbook and practical learning tools',
    'Un cahier de psychologie et des outils pratiques',
    'كراس علم النفس وأدوات تعلّم عملية',
  ),
  search: photo(
    'search',
    'Books and learning materials on an academy research desk',
    'Des livres et supports sur un bureau de recherche à l’académie',
    'كتب ومواد تعليمية على مكتب بحث في الأكاديمية',
  ),
} satisfies Record<string, PeoplePhoto>;
