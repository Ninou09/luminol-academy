import type { Locale } from '@luminol/localization';
import type { SchoolSlug } from './schools';

export type SchoolSummary = {
  slug: SchoolSlug;
  name: string;
  promise: string;
  suggestions: { title: string; path: string; formats: readonly string[] }[];
};

export const schoolQuiz = {
  en: {
    eyebrow: 'Find your school',
    title: 'Find your path at Luminol',
    intro:
      'Choose a subject and a goal. We’ll show you where to begin, using the academy’s published information. Choosing an answer doesn’t send an enquiry.',
    questions: [
      'What interests you?',
      'What would you like to do?',
      'Which format suits you?',
      'Which language should we open the links in?',
    ],
    study: 'Explore programmes',
    consult: 'Request a consultation',
    read: 'Find learning materials',
    ask: 'Ask about enrolment',
    online: 'Online',
    inPerson: 'At the academy in Blida',
    either: 'Either format',
    progress: 'Question',
    back: 'Back',
    restart: 'Start again',
    openSchool: 'Explore this school',
    talk: 'Talk to the team',
    resultEyebrow: 'Your starting point',
    none: 'We couldn’t verify a programme for this selection. The team can help you check the options.',
    note: 'This guide is for orientation only. The team confirms availability and dates.',
    library: 'Visual maps and worksheets',
    resources: 'Explore the learning approach',
  },
  fr: {
    eyebrow: 'Trouvez votre école',
    title: 'Trouvez votre voie à Luminol',
    intro:
      'Choisissez un domaine et un objectif. Nous vous orienterons à partir des informations publiées par l’académie. Répondre à ces questions n’envoie pas de demande à l’académie.',
    questions: [
      'Quel domaine vous intéresse ?',
      'Que souhaitez-vous faire ?',
      'Quel format vous convient ?',
      'Dans quelle langue ouvrir les liens ?',
    ],
    study: 'Explorer les formations',
    consult: 'Demander une consultation',
    read: 'Trouver des ressources pédagogiques',
    ask: 'Me renseigner sur les inscriptions',
    online: 'En ligne',
    inPerson: 'À l’académie à Blida',
    either: 'Les deux me conviennent',
    progress: 'Question',
    back: 'Retour',
    restart: 'Recommencer',
    openSchool: 'Découvrir cette école',
    talk: 'Parler à l’équipe',
    resultEyebrow: 'Votre point de départ',
    none: 'Nous ne pouvons pas confirmer de formation pour cette sélection. Contactez l’équipe pour connaître les possibilités.',
    note: 'Ce guide vous aide à vous orienter. L’équipe confirme les disponibilités et les dates.',
    library: 'Cartes visuelles et fiches pratiques',
    resources: 'Découvrir le parcours pédagogique',
  },
  ar: {
    eyebrow: 'اعثر على مدرستك',
    title: 'اكتشف مسارك في لومينول',
    intro:
      'اختر المجال والهدف لنقترح عليك نقطة بداية بناءً على المعلومات المنشورة في الأكاديمية. لا يُرسَل أي طلب إلى الأكاديمية بمجرد الإجابة عن هذه الأسئلة.',
    questions: [
      'ما المجال الذي يهمك؟',
      'ماذا تريد أن تفعل؟',
      'ما الصيغة التي تناسبك؟',
      'بأي لغة تفضّل فتح الروابط؟',
    ],
    study: 'استكشاف البرامج',
    consult: 'طلب استشارة',
    read: 'البحث عن موارد تعليمية',
    ask: 'الاستفسار عن التسجيل',
    online: 'عن بُعد',
    inPerson: 'في الأكاديمية بالبليدة',
    either: 'كلاهما مناسب',
    progress: 'السؤال',
    back: 'رجوع',
    restart: 'ابدأ من جديد',
    openSchool: 'استكشف هذه المدرسة',
    talk: 'تحدّث مع الفريق',
    resultEyebrow: 'نقطة البداية المقترحة',
    none: 'لم نتمكن من تأكيد وجود برنامج مطابق لهذه الاختيارات. تواصل مع الفريق للتحقق من الخيارات المتاحة.',
    note: 'هذا الدليل للتوجيه فقط. يؤكد الفريق المواعيد والتوافر.',
    library: 'خرائط بصرية وأوراق عمل',
    resources: 'تعرّف على مسار التعلّم',
  },
} as const satisfies Record<Locale, Record<string, string | readonly string[]>>;

export function suggestedCourses(school: SchoolSummary, format: string) {
  return school.suggestions
    .filter((item) => format === 'either' || item.formats.includes(format))
    .slice(0, 3);
}
