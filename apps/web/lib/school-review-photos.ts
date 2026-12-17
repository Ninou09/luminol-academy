import type { PeoplePhoto } from './people-photos';

// AI-assisted editorial images selected by the academy for these school pages.
const photo = (name: string, en: string, fr: string, ar: string, width = 1448, height = 1086): PeoplePhoto => ({
  src: `/media/school-review/${name}.webp`, width, height, alt: { en, fr, ar },
});

export const schoolReviewPhotos = {
  overviewLanguage: photo('overview-language', 'Language learning materials and flags in a classroom', 'Matériel de langues et drapeaux dans une salle de classe', 'مواد لتعلّم اللغات وأعلام في قاعة دراسية'),
  psychologyHero: photo('psych-hero', 'A trainer leads a psychology lesson', 'Une formatrice anime un cours de psychologie', 'مدرّبة تقدّم درسًا في علم النفس', 1672, 941),
  psychologyPromise: photo('psych-promise', 'Learners discuss an exercise together', 'Des apprenants discutent ensemble d’un exercice', 'متعلّمون يناقشون تمرينًا معًا', 1836, 857),
  psychologyAct: photo('psych-act', 'A group discusses an exercise during a psychology workshop', 'Un groupe discute d’un exercice pendant un atelier de psychologie', 'مجموعة تناقش تمرينًا خلال ورشة في علم النفس'),
  languagePromise: photo('language-promise', 'Language materials and flags in a classroom', 'Matériel de langues et drapeaux dans une salle', 'مواد للغات وأعلام في قاعة دراسية', 1817, 866),
  english: photo('language-english', 'English language study materials on a desk', 'Matériel d’apprentissage de l’anglais sur une table', 'مواد لتعلّم الإنجليزية على طاولة'),
  french: photo('language-french', 'French flag and study materials in a classroom', 'Drapeau français et matériel de cours dans une salle', 'العلم الفرنسي ومواد الدراسة في قاعة'),
  levels: photo('language-levels', 'A teacher and learner review an exercise', 'Une enseignante et une apprenante examinent un exercice', 'مدرّسة ومتعلّمة تراجعان تمرينًا'),
  speaking: photo('language-speaking', 'Learners practise conversation with a teacher', 'Des apprenants pratiquent la conversation avec une enseignante', 'متعلّمون يتدرّبون على المحادثة مع مدرّسة'),
  assessment: photo('language-assessment', 'A language assessment and headphones on a desk', 'Une évaluation de langue et un casque sur une table', 'تقييم لغوي وسماعات على طاولة'),
  practice: photo('language-practice', 'Two learners practise speaking together', 'Deux apprenants s’exercent à parler ensemble', 'متعلّمان يتدرّبان على المحادثة'),
  voice: photo('language-voice', 'A learner speaks with a group in class', 'Une apprenante prend la parole dans un groupe', 'متعلّمة تتحدث أمام مجموعة في الصف'),
  languageAudience: photo('language-audience', 'A learning space prepared for students', 'Un espace d’apprentissage préparé pour les étudiants', 'مساحة تعلّم معدّة للطلاب'),
  trainingHero: photo('training-hero', 'A professional training workshop', 'Un atelier de formation professionnelle', 'ورشة تكوين مهني', 1672, 941),
  trainingPromise: photo('training-promise', 'A practical professional training session', 'Une séance de formation professionnelle pratique', 'جلسة عملية في التكوين المهني', 1817, 866),
  leadership: photo('training-leadership', 'Participants work on a leadership exercise', 'Des participants travaillent sur un exercice de leadership', 'مشاركون يعملون على تمرين في القيادة'),
  communication: photo('training-communication', 'Participants practise professional communication', 'Des participants pratiquent la communication professionnelle', 'مشاركون يتدرّبون على التواصل المهني'),
  digital: photo('training-digital', 'A laptop and notes for digital skills practice', 'Un ordinateur et des notes pour pratiquer les compétences numériques', 'حاسوب وملاحظات للتدرّب على المهارات الرقمية'),
  workshop: photo('training-workshop', 'Participants work together during a workshop', 'Des participants travaillent ensemble pendant un atelier', 'مشاركون يعملون معًا خلال ورشة'),
  outcome: photo('training-outcome', 'A training plan on a desk', 'Un plan de formation sur une table', 'خطة تدريب على طاولة'),
  trainingPractice: photo('training-practice', 'A practical group learning activity', 'Une activité pratique d’apprentissage en groupe', 'نشاط تعلّم جماعي عملي'),
  apply: photo('training-apply', 'A laptop and notes on a classroom desk', 'Un ordinateur et des notes sur une table de classe', 'حاسوب وملاحظات على طاولة في قاعة'),
  trainingAudience: photo('training-audience', 'Adult learners arrive for a training session', 'Des adultes arrivent pour une séance de formation', 'متعلّمون بالغون يصلون إلى جلسة تدريب'),
} satisfies Record<string, PeoplePhoto>;
