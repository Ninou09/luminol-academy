import type { Locale } from '@luminol/localization';
import {
  getGuideCourse,
  type AssistantGuideState,
  type GuideFormat,
  type GuideGoal,
  type GuideLanguage,
  type GuideNavigation,
  type GuideSeed,
} from './assistant-guide';

type GuideCopy = {
  open: string;
  close: string;
  back: string;
  reset: string;
  progress: string;
  goalsTitle: string;
  goalsIntro: string;
  goals: Record<GuideGoal, string>;
  otherDirections: string;
  navigation: Record<GuideNavigation, string>;
  coursesTitle: string;
  coursesIntro: string;
  outline: string;
  add: string;
  remove: string;
  selected: string;
  shortlist: string;
  limit: string;
  compare: string;
  prepare: string;
  consultation: string;
  general: string;
  enquiryTitle: string;
  enquiryIntro: string;
  languageLabel: string;
  formatLabel: string;
  languages: Record<GuideLanguage, string>;
  formats: Record<GuideFormat, string>;
  draftLabel: string;
  copy: string;
  copied: string;
  copyError: string;
  contact: string;
  founderLanguage: string;
  outcomes: Record<GuideSeed['kind'], string>;
};
export const assistantGuideCopy: Record<Locale, GuideCopy> = {
  en: {
    open: 'Guide me step by step',
    close: 'Close guide',
    back: 'Back',
    reset: 'Start over',
    progress: 'Guided help · on this device',
    goalsTitle: 'What would you like to explore?',
    goalsIntro:
      'Choose a learning topic to see reviewed outlines, or prepare a question for reception.',
    goals: {
      'clinical-methods': 'Psychology methods',
      'child-learning': 'Child development and learning',
      family: 'Couples and family counselling',
      parenting: 'Parenting and education',
      'other-training': 'Other professional training',
    },
    otherDirections: 'Other academy directions',
    navigation: {
      languages: 'Language school',
      professional: 'Professional training school',
      resources: 'Visual learning resources',
      events: 'Academy events',
    },
    coursesTitle: 'Explore the reviewed outlines',
    coursesIntro:
      'These are published educational outlines, not a medical assessment or confirmed enrolment. Ask reception about the next cohort, teaching language and format.',
    outline: 'Read outline',
    add: 'Add to comparison',
    remove: 'Remove from comparison',
    selected: 'Selected',
    shortlist: 'Your comparison',
    limit: 'Choose two or three outlines. Remove one to add another.',
    compare: 'Open comparison',
    prepare: 'Prepare an enquiry',
    consultation: 'Ask about a consultation',
    general: 'Prepare a general enquiry',
    enquiryTitle: 'Prepare your question',
    enquiryIntro:
      'Nothing is sent. Choose optional preferences and copy the draft yourself, or open the official form. Do not enter personal or medical details here.',
    languageLabel: 'Preferred language',
    formatLabel: 'Preferred format',
    languages: {
      unspecified: 'Not sure',
      ar: 'Arabic',
      fr: 'French',
      en: 'English',
    },
    formats: {
      unspecified: 'Not sure',
      onsite: 'In person in Blida',
      online: 'Online',
    },
    draftLabel: 'Your copyable enquiry draft',
    copy: 'Copy draft',
    copied: 'Draft copied',
    copyError: 'Select the draft text to copy it manually.',
    contact: 'Open official enquiry form',
    founderLanguage:
      'This educator teaches psychology in French and Arabic, not English. Ask reception whether another option fits your preferred language.',
    outcomes: {
      compare: 'Compare these outlines interactively',
      orientation: 'Explore these outlines interactively',
      course: 'Prepare a question about this programme',
    },
  },
  fr: {
    open: 'Être guidé étape par étape',
    close: 'Fermer le guide',
    back: 'Retour',
    reset: 'Recommencer',
    progress: 'Guide interactif · sur cet appareil',
    goalsTitle: 'Que souhaitez-vous explorer ?',
    goalsIntro:
      'Choisissez un thème pour découvrir les programmes étudiés, ou préparez une question pour l’accueil.',
    goals: {
      'clinical-methods': 'Approches en psychologie',
      'child-learning': 'Développement et apprentissage de l’enfant',
      family: 'Conseil conjugal et familial',
      parenting: 'Parentalité et éducation',
      'other-training': 'Autres formations professionnelles',
    },
    otherDirections: 'Autres espaces de l’académie',
    navigation: {
      languages: 'École de langues',
      professional: 'École de formation professionnelle',
      resources: 'Ressources pédagogiques visuelles',
      events: 'Événements de l’académie',
    },
    coursesTitle: 'Explorez les programmes étudiés',
    coursesIntro:
      'Il s’agit de programmes pédagogiques publiés, et non d’une évaluation médicale ou d’une inscription confirmée. Confirmez auprès de l’accueil la prochaine session, sa langue et sa modalité.',
    outline: 'Lire le programme',
    add: 'Ajouter à la comparaison',
    remove: 'Retirer de la comparaison',
    selected: 'Sélectionné',
    shortlist: 'Votre comparaison',
    limit:
      'Choisissez deux ou trois programmes. Retirez-en un pour en ajouter un autre.',
    compare: 'Ouvrir la comparaison',
    prepare: 'Préparer une demande',
    consultation: 'Se renseigner sur une consultation',
    general: 'Préparer une demande générale',
    enquiryTitle: 'Préparez votre question',
    enquiryIntro:
      'Rien n’est envoyé. Choisissez des préférences facultatives et copiez vous-même le brouillon, ou ouvrez le formulaire officiel. N’indiquez aucune donnée personnelle ou médicale ici.',
    languageLabel: 'Langue souhaitée',
    formatLabel: 'Modalité souhaitée',
    languages: {
      unspecified: 'Je ne sais pas',
      ar: 'Arabe',
      fr: 'Français',
      en: 'Anglais',
    },
    formats: {
      unspecified: 'Je ne sais pas',
      onsite: 'En présentiel à Blida',
      online: 'En ligne',
    },
    draftLabel: 'Votre brouillon de demande',
    copy: 'Copier le brouillon',
    copied: 'Brouillon copié',
    copyError: 'Sélectionnez le texte pour le copier manuellement.',
    contact: 'Ouvrir le formulaire officiel',
    founderLanguage:
      'Cette formatrice enseigne la psychologie en français et en arabe, pas en anglais. Demandez à l’accueil si une autre option correspond à votre langue souhaitée.',
    outcomes: {
      compare: 'Comparer ces programmes avec le guide',
      orientation: 'Explorer ces programmes avec le guide',
      course: 'Préparer une question sur cette formation',
    },
  },
  ar: {
    open: 'أرشدني خطوة بخطوة',
    close: 'إغلاق الدليل',
    back: 'رجوع',
    reset: 'البدء من جديد',
    progress: 'دليل تفاعلي · على هذا الجهاز',
    goalsTitle: 'ماذا تريد أن تستكشف؟',
    goalsIntro:
      'اختر موضوعًا تعليميًا للاطلاع على المحاور المنشورة، أو حضّر سؤالًا للاستقبال.',
    goals: {
      'clinical-methods': 'مقاربات علم النفس',
      'child-learning': 'نمو الطفل والتعلم',
      family: 'الإرشاد الزواجي والأسري',
      parenting: 'الوالدية والتربية',
      'other-training': 'تكوينات مهنية أخرى',
    },
    otherDirections: 'مسارات أخرى في الأكاديمية',
    navigation: {
      languages: 'مدرسة اللغات',
      professional: 'مدرسة التكوين المهني',
      resources: 'موارد تعليمية بصرية',
      events: 'فعاليات الأكاديمية',
    },
    coursesTitle: 'استكشف المحاور المنشورة',
    coursesIntro:
      'هذه محاور تعليمية منشورة وليست تقييمًا طبيًا أو تسجيلًا مؤكدًا. اسأل الاستقبال عن الفوج القادم ولغة التدريس والصيغة.',
    outline: 'اقرأ محاور البرنامج',
    add: 'أضف إلى المقارنة',
    remove: 'أزل من المقارنة',
    selected: 'تم الاختيار',
    shortlist: 'قائمة المقارنة',
    limit: 'اختر برنامجين أو ثلاثة. أزل برنامجًا لإضافة آخر.',
    compare: 'افتح المقارنة',
    prepare: 'حضّر استفسارًا',
    consultation: 'استفسر عن استشارة',
    general: 'حضّر استفسارًا عامًا',
    enquiryTitle: 'حضّر سؤالك',
    enquiryIntro:
      'لا يتم إرسال أي شيء. اختر تفضيلات اختيارية وانسخ المسودة بنفسك، أو افتح النموذج الرسمي. لا تدخل أي معلومات شخصية أو طبية هنا.',
    languageLabel: 'اللغة المفضلة',
    formatLabel: 'الصيغة المفضلة',
    languages: {
      unspecified: 'لم أحدد',
      ar: 'العربية',
      fr: 'الفرنسية',
      en: 'الإنجليزية',
    },
    formats: {
      unspecified: 'لم أحدد',
      onsite: 'حضوريًا في البليدة',
      online: 'عن بُعد',
    },
    draftLabel: 'مسودة استفسارك',
    copy: 'انسخ المسودة',
    copied: 'تم نسخ المسودة',
    copyError: 'حدد نص المسودة لنسخه يدويًا.',
    contact: 'افتح نموذج الاستفسار الرسمي',
    founderLanguage:
      'تدرّس هذه المدرّبة علم النفس بالفرنسية والعربية وليس بالإنجليزية. اسأل الاستقبال عن خيار آخر يناسب اللغة التي تفضّلها.',
    outcomes: {
      compare: 'قارن هذه البرامج تفاعليًا',
      orientation: 'استكشف هذه البرامج بالدليل',
      course: 'حضّر سؤالًا حول هذا البرنامج',
    },
  },
};

/** Generated from selected public labels and fixed preferences only. No
 * visitor messages, names, clinical information or prices can enter a draft.
 */
export function buildGuideDraft(
  state: AssistantGuideState,
  locale: Locale,
): string | null {
  const target = state.target;
  if (!target || state.screen !== 'enquiry') return null;
  const text = assistantGuideCopy[locale];
  const course = target.kind === 'course' ? getGuideCourse(target.slug) : null;
  if (target.kind === 'course' && !course) return null;
  const title = course?.title[locale];
  const preferences = [
    state.language !== 'unspecified'
      ? `${text.languageLabel}: ${text.languages[state.language]}`
      : '',
    state.format !== 'unspecified'
      ? `${text.formatLabel}: ${text.formats[state.format]}`
      : '',
  ].filter(Boolean);
  const introduction = {
    en: title
      ? `Hello, I am interested in ${title}. Could you confirm the next cohort, participation requirements, teaching language and format?`
      : target.kind === 'consultation'
        ? 'Hello, I would like information about requesting a consultation. Could you confirm availability, language, format and the next step for making an appointment?'
        : 'Hello, I would like information about Luminol Academy. Could you tell me what educational options are currently available and how to get further information?',
    fr: title
      ? `Bonjour, je m’intéresse à la formation « ${title} ». Pourriez-vous confirmer la prochaine session, les conditions de participation, sa langue et sa modalité ?`
      : target.kind === 'consultation'
        ? 'Bonjour, je souhaite me renseigner sur une consultation. Pourriez-vous confirmer les disponibilités, la langue, la modalité et la démarche pour prendre rendez-vous ?'
        : 'Bonjour, je souhaite obtenir des renseignements sur Luminol Academy. Pourriez-vous me préciser les options pédagogiques disponibles et la démarche pour en savoir plus ?',
    ar: title
      ? `مرحبًا، أود الاستفسار عن برنامج «${title}». هل يمكنكم تأكيد الفوج القادم وشروط المشاركة ولغة التدريس والصيغة؟`
      : target.kind === 'consultation'
        ? 'مرحبًا، أود الاستفسار عن طلب استشارة. هل يمكنكم تأكيد التوفر واللغة والصيغة والخطوة التالية لحجز موعد؟'
        : 'مرحبًا، أود الاستفسار عن أكاديمية لومينول. هل يمكنكم توضيح الخيارات التعليمية المتاحة وكيفية الحصول على مزيد من المعلومات؟',
  }[locale];
  const thanks = { en: 'Thank you.', fr: 'Merci.', ar: 'شكرًا.' }[locale];
  return [introduction, ...preferences, thanks].join('\n');
}
