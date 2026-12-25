import type { Locale } from '@luminol/localization';

// Each course owns its editorial colour theme. Images are conceptual still
// lifes, never documentary photography or evidence of training outcomes.
const visuals = {
  'cbt-techniques-course': ['cbt', 'petrol'],
  'eft-training-course': ['eft', 'sapphire'],
  'marriage-counseling-course': ['marriage', 'wine'],
  'family-counselor-course': ['family', 'jade'],
  'schema-therapy-course': ['schema', 'garnet'],
  'learning-difficulties-course': ['learning-difficulties', 'teal'],
  'child-psychology-diagnosis-intervention': ['child', 'aubergine'],
  'acceptance-commitment-therapy-act': ['act', 'evergreen'],
  'effective-parenting-program': ['parenting', 'chestnut'],
  'learning-difficulties-parents-teachers': ['parents-teachers', 'ocean'],
  'self-hypnosis': ['self-hypnosis', 'indigo'],
  'short-term-therapies': ['short-term', 'graphite'],
} as const;

export const programmeVisualCopy = {
  en: {
    illustration: 'AI-generated artwork',
    disclosure:
      'Visuals created with AI present the subject; they are not photographs of actual Academy sessions.',
    formCredit: 'Course artwork, not a session photograph.',
    archiveNote:
      'The separate archive photographs above are from Luminol Academy.',
    training: 'Discover the course',
    outline: 'Explore the syllabus',
    original: 'Explore the learning context',
    next: 'Plan your next step',
    step1: 'Explore the published topics',
    step2: 'Request programme information',
    step3: 'Confirm the details with our team',
    note: 'An enquiry is not an enrolment or a payment.',
  },
  fr: {
    illustration: 'Création visuelle par IA',
    disclosure:
      'Les visuels créés à l’aide de l’IA présentent le sujet ; ils ne sont pas des photographies de séances réelles de l’académie.',
    formCredit: 'Visuel du programme, pas une photo de séance.',
    archiveNote:
      'Les photographies d’archives présentées séparément ci-dessus proviennent de Luminol Academy.',
    training: 'Découvrir le programme',
    outline: 'Explorer le programme',
    original: 'Découvrir le contexte pédagogique',
    next: 'Préparer votre prochaine étape',
    step1: 'Consulter les thèmes publiés',
    step2: 'Demander des informations',
    step3: 'Confirmer les modalités avec notre équipe',
    note: 'Une demande ne constitue ni une inscription ni un paiement.',
  },
  ar: {
    illustration: 'عمل بصري مولّد بالذكاء الاصطناعي',
    disclosure:
      'تُقدّم الصور المنشأة بمساعدة الذكاء الاصطناعي موضوع التكوين، ولا توثّق حصصًا تدريبية حقيقية للأكاديمية.',
    formCredit: 'عمل بصري عن البرنامج، وليس صورة لجلسة فعلية.',
    archiveNote: 'صور الأرشيف المعروضة بصورة منفصلة أعلاه من أكاديمية لومينول.',
    training: 'اكتشف البرنامج',
    outline: 'استكشف المحاور',
    original: 'استكشف سياق التعلّم',
    next: 'خطّط لخطوتك التالية',
    step1: 'اطّلع على المحاور المنشورة',
    step2: 'اطلب معلومات حول البرنامج',
    step3: 'أكّد التفاصيل مع فريقنا',
    note: 'طلب المعلومات ليس تسجيلًا ولا دفعًا.',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function getProgrammeVisual(slug: string) {
  const entry = visuals[slug as keyof typeof visuals];
  return entry
    ? {
        key: entry[0],
        theme: entry[1],
        src: `/media/programmes/thematic/${entry[0]}.webp`,
      }
    : null;
}
