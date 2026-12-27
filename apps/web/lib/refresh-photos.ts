import type { PeoplePhoto } from './people-photos';

// AI-assisted editorial scenes commissioned for the public website.
const photo = (
  file: string,
  en: string,
  fr: string,
  ar: string,
  width = 1536,
  height = 1024,
): PeoplePhoto => ({
  src: `/media/refresh-2026/${file}.webp`,
  width,
  height,
  alt: { en, fr, ar },
});

export const refreshPhotos = {
  languageAudience: photo(
    'language-audience',
    'Adult learners and their instructor in a classroom',
    'Des adultes et leur formateur dans une salle de classe',
    'متعلمون بالغون ومدرّبهم في قاعة دراسية',
    1448,
    1086,
  ),
  psychListen: photo(
    'psych-listen',
    'A professional listens during a conversation',
    'Une professionnelle écoute pendant un échange',
    'أخصائية تصغي خلال حوار',
  ),
  psychClarity: photo(
    'psych-clarity',
    'A psychology workbook and diagram on a desk',
    'Un cahier de psychologie et un schéma sur un bureau',
    'كراس علم النفس ومخطط على مكتب',
  ),
  psychForward: photo(
    'psych-forward',
    'A learner writes a personal plan',
    'Une personne rédige un projet personnel',
    'متعلّم يكتب خطة شخصية',
  ),
  psychPeople: photo(
    'psych-people',
    'A counselling space prepared for a conversation',
    'Un espace de consultation préparé pour un échange',
    'مساحة استشارة مهيّأة للحوار',
  ),
  homePsych: photo(
    'home-psych',
    'Psychology teaching materials in a classroom',
    'Du matériel pédagogique de psychologie dans une salle',
    'مواد لتعليم علم النفس في قاعة',
  ),
  homeLanguages: photo(
    'home-languages',
    'Language learning materials in a classroom',
    'Du matériel d’apprentissage des langues dans une salle',
    'مواد لتعلّم اللغات في قاعة دراسية',
  ),
  homeTraining: photo(
    'home-training',
    'A classroom prepared for a professional workshop',
    'Une salle préparée pour un atelier professionnel',
    'قاعة مهيّأة لورشة تدريب مهني',
  ),
  act: photo(
    'act',
    'A values and actions exercise for an ACT workshop',
    'Un exercice sur les valeurs et les actions pour un atelier ACT',
    'تمرين حول القيم والأفعال لورشة القبول والالتزام',
  ),
  consultHero: photo(
    'consult-hero',
    'A quiet consultation room with two armchairs',
    'Un cabinet calme avec deux fauteuils',
    'غرفة استشارة هادئة فيها مقعدان',
    1672,
    941,
  ),
  consultIndividual: photo(
    'consult-individual',
    'A professional and an adult in conversation',
    'Une professionnelle échange avec une adulte',
    'أخصائية تتحاور مع امرأة بالغة',
  ),
  consultCouple: photo(
    'consult-couple',
    'A couple and a professional in conversation',
    'Un couple échange avec une professionnelle',
    'زوجان يتحاوران مع أخصائية',
  ),
  consultFamily: photo(
    'consult-family',
    'A family talks with a professional',
    'Une famille échange avec une professionnelle',
    'عائلة تتحاور مع أخصائية',
  ),
  consultWide: photo(
    'consult-wide',
    'A receptionist welcomes a visitor',
    'Une réceptionniste accueille un visiteur',
    'موظفة استقبال ترحّب بزائر',
    2172,
    724,
  ),
} satisfies Record<string, PeoplePhoto>;

// Approved covers for the Our Schools overview only.
export const schoolOverviewPhotos = {
  psychology: photo(
    'school-psychology-seminar',
    'Adult learners discuss a cognitive behavioural therapy diagram at a table',
    'Des adultes examinent un schéma de thérapie cognitivo-comportementale autour d’une table',
    'متعلمون بالغون يناقشون مخطط العلاج المعرفي السلوكي حول طاولة',
    1774,
    887,
  ),
  languages: photo(
    'school-languages-flags',
    'Algerian, French and British flags beside language textbooks and headphones',
    'Drapeaux algérien, français et britannique près de manuels de langues et d’un casque',
    'أعلام الجزائر وفرنسا وبريطانيا بجوار كتب اللغات وسماعات الرأس',
    1983,
    793,
  ),
  training: photo(
    'school-professional-training',
    'A trainer demonstrates active listening and constructive feedback to women in a professional communication workshop',
    'Une formatrice présente l’écoute active et le retour constructif à des femmes lors d’un atelier de communication professionnelle',
    'مدرّبة تشرح الإصغاء الفعّال والتغذية الراجعة البنّاءة لمتعلمات في ورشة التواصل المهني',
    1983,
    793,
  ),
} satisfies Record<string, PeoplePhoto>;
