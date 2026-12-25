import type { Locale } from '@luminol/localization';
import { clinicalPathways, familyPathways } from './psychology-library';

type Translation = readonly [en: string, fr: string, ar: string];
type Localized<T> = Readonly<Record<Locale, T>>;

export type ReviewedProgrammeOutline = {
  slug: string;
  sourceSlug: string;
  sourceHref: string;
  title: Localized<string>;
  summary: Localized<string>;
  modules: Localized<readonly string[]>;
  audience: Localized<readonly string[]>;
  benefits: Localized<readonly string[]>;
  instructor: Localized<string>;
  relatedSlugs: readonly string[];
};

const ACT_SLUG = 'acceptance-commitment-therapy-act';
const ACT_SOURCE_SLUG = 'act-therapy-techniques-course';
const localized = ([en, fr, ar]: Translation): Localized<string> => ({
  en,
  fr,
  ar,
});
const lists = (
  items: readonly Translation[],
): Localized<readonly string[]> => ({
  en: items.map((item) => item[0]),
  fr: items.map((item) => item[1]),
  ar: items.map((item) => item[2]),
});
const psychologists = [
  'Psychologists',
  'Psychologues',
  'الأخصائيون النفسانيون',
] as const;
const instructor = localized([
  'Kheddaoui Fettouma',
  'Kheddaoui Fettouma',
  'فطومة خداوي',
]);
// These describe resources in the original syllabus, not a promise for an
// upcoming cohort. Availability and current enrolment terms must be confirmed.
const standardBenefits = [
  [
    'Recordings for six months and course materials',
    'Enregistrements pendant six mois et supports de formation',
    'تسجيلات لمدة ستة أشهر ومواد علمية للدورة',
  ],
  [
    'Practice between sessions and supervised follow-up',
    'Mises en pratique entre les séances et suivi supervisé',
    'تطبيقات بين المحاضرات ومتابعة إشرافية',
  ],
  [
    'Attendance certificate showing training hours',
    'Attestation de présence indiquant les heures de formation',
    'شهادة حضور تبيّن عدد ساعات التكوين',
  ],
] as const satisfies readonly Translation[];

export function canonicalReviewedProgrammeSlug(slug: string): string {
  return slug === ACT_SOURCE_SLUG ? ACT_SLUG : slug;
}

export function reviewedProgrammePath(slug: string): string {
  return `/programmes/${canonicalReviewedProgrammeSlug(slug)}`;
}

function outline(
  sourceSlug: string,
  modules: readonly Translation[],
  audience: readonly Translation[],
  benefits: readonly Translation[],
  relatedSlugs: readonly string[],
): ReviewedProgrammeOutline {
  const pathway = [...clinicalPathways, ...familyPathways].find(
    (item) => item.slug === sourceSlug,
  );
  if (!pathway) throw new Error(`Unknown reviewed outline: ${sourceSlug}`);
  return {
    slug: canonicalReviewedProgrammeSlug(sourceSlug),
    sourceSlug,
    sourceHref: `https://luminolacademy.nl/${sourceSlug}`,
    title: pathway.title,
    summary: pathway.summary,
    modules: lists(modules),
    audience: lists(audience),
    benefits: lists(benefits),
    instructor,
    relatedSlugs: relatedSlugs.map(canonicalReviewedProgrammeSlug),
  };
}

// Source: the academy's original public Arabic programme pages, reviewed
// 2026-12-25. Each translation is a concise educational paraphrase. No current
// dates, prices, clinical outcomes, eligibility or availability are inferred.
export const reviewedProgrammeOutlines = [
  outline(
    'cbt-techniques-course',
    [
      [
        'Origins and theoretical foundations of CBT; the practitioner’s role',
        'Origines et fondements théoriques des TCC ; rôle du praticien',
        'نشأة العلاج المعرفي السلوكي وأسسه النظرية ودور المعالج',
      ],
      [
        'Understanding the cognitive behavioural model of psychological difficulties',
        'Comprendre le modèle cognitivo-comportemental des difficultés psychologiques',
        'فهم النموذج المعرفي السلوكي للصعوبات النفسية',
      ],
      [
        'Recognising automatic thoughts, intermediate beliefs and core beliefs',
        'Repérer les pensées automatiques et les croyances intermédiaires et fondamentales',
        'التعرّف على الأفكار التلقائية والمعتقدات الوسيطة والجوهرية',
      ],
      [
        'Assessment interviews, gathering information and case formulation',
        'Entretiens d’évaluation, recueil des informations et formulation de cas',
        'المقابلات التشخيصية وجمع المعلومات وصياغة الحالة',
      ],
      [
        'Baseline assessment, treatment planning and session structure',
        'Évaluation initiale, planification thérapeutique et structure des séances',
        'القياس القبلي وبناء الخطة العلاجية وتنظيم الجلسات',
      ],
      [
        'Challenges in CBT practice',
        'Défis de la pratique des TCC',
        'التحديات في ممارسة العلاج المعرفي السلوكي',
      ],
    ],
    [psychologists],
    standardBenefits,
    ['schema-therapy-course', ACT_SLUG],
  ),
  outline(
    'eft-training-course',
    [
      [
        'Introduction to EFT and its place in psychological practice',
        'Introduction à l’EFT et à sa place en pratique psychologique',
        'التعريف بتقنية EFT وموقعها في الممارسة النفسية',
      ],
      [
        'Distinguishing EFT from Thought Field Therapy (TFT)',
        'Distinguer l’EFT de la thérapie du champ mental (TFT)',
        'التمييز بين تقنيتي EFT وTFT',
      ],
      [
        'Reviewing the emotional, psychosomatic and wellbeing themes of the syllabus',
        'Étude des thèmes émotionnels, psychosomatiques et du bien-être dans le programme',
        'دراسة موضوعات الانفعال والأعراض النفسجسدية والرفاه في المنهج',
      ],
      [
        'Baseline assessment and steps of the EFT protocol',
        'Évaluation initiale et étapes du protocole EFT',
        'القياس القبلي وخطوات بروتوكول EFT',
      ],
      [
        'Individual and group training exercises',
        'Exercices individuels et collectifs',
        'تدريبات فردية وجماعية',
      ],
    ],
    [psychologists, ['Physicians', 'Médecins', 'الأطباء']],
    [
      [
        'Practice-focused teaching',
        'Formation axée sur la pratique',
        'تكوين يركّز على التطبيق',
      ],
    ],
    ['cbt-techniques-course', ACT_SLUG],
  ),
  outline(
    'marriage-counseling-course',
    [
      [
        'Couple relationships: characteristics, life cycle and emotional connection',
        'Relations conjugales : caractéristiques, cycle de vie et lien affectif',
        'خصائص العلاقات الزوجية ودورة حياتها والعلاقة العاطفية',
      ],
      [
        'Communication skills and assessment instruments',
        'Compétences de communication et outils d’évaluation',
        'مهارات التواصل وأدوات التقييم',
      ],
      [
        'Intimacy-related difficulties and factors contributing to couple problems',
        'Difficultés liées à l’intimité et facteurs des problèmes conjugaux',
        'صعوبات العلاقة الحميمية وعوامل المشكلات الزوجية',
      ],
      [
        'Couples assessment, interview boundaries and counselling versus therapy',
        'Évaluation du couple, cadre de l’entretien et distinction entre conseil et thérapie',
        'تشخيص الاضطرابات الزوجية وضوابط المقابلة والتمييز بين الإرشاد والعلاج',
      ],
      [
        'Planning and following up on support; emotional intelligence and connection',
        'Élaboration et suivi de l’accompagnement ; intelligence émotionnelle et lien affectif',
        'إعداد برنامج التكفّل ومتابعته وتنمية الذكاء الوجداني والمودة',
      ],
    ],
    [psychologists],
    standardBenefits,
    ['family-counselor-course', 'effective-parenting-program'],
  ),
  outline(
    'family-counselor-course',
    [
      [
        'Basic concepts of family counselling',
        'Concepts fondamentaux du conseil familial',
        'المفاهيم الأساسية للإرشاد الأسري',
      ],
      [
        'Couple relationships: characteristics, assessment and solution-focused strategies',
        'Relations conjugales : caractéristiques, évaluation et stratégies centrées sur les solutions',
        'العلاقات الزوجية: خصائصها وتقييمها واستراتيجيات إيجاد الحلول',
      ],
      [
        'Parent-child relationships: understanding difficulties and exploring solutions',
        'Relations parentales : comprendre les difficultés et explorer des solutions',
        'العلاقات الوالدية: فهم الصعوبات واستكشاف الحلول',
      ],
      [
        'Family relationships: assessment, solution strategies and interviews',
        'Relations familiales : évaluation, stratégies de solutions et entretiens',
        'العلاقات الأسرية: التقييم واستراتيجيات الحلول وتسيير المقابلات',
      ],
      [
        'Practice exercises across the three relationship contexts',
        'Exercices pratiques dans les trois contextes relationnels',
        'تدريبات تطبيقية في السياقات الثلاثة للعلاقات',
      ],
    ],
    [
      psychologists,
      [
        'Family counsellors and social-work professionals interested in family issues',
        'Conseillers familiaux et travailleurs sociaux intéressés par les questions familiales',
        'المستشارون الأسريون والأخصائيون الاجتماعيون المهتمون بشؤون الأسرة',
      ],
      [
        'Students of Islamic sciences and people working in reconciliation',
        'Étudiants en sciences islamiques et personnes œuvrant à la réconciliation',
        'دارسو العلوم الشرعية والعاملون في إصلاح ذات البين',
      ],
    ],
    standardBenefits.slice(0, 2),
    ['marriage-counseling-course', 'effective-parenting-program'],
  ),
  outline(
    'schema-therapy-course',
    [
      [
        'Recognising cognitive schemas and the theoretical framework of schema therapy',
        'Identifier les schémas cognitifs et le cadre théorique de la thérapie des schémas',
        'التعرّف على المخططات المعرفية والإطار النظري للعلاج بالمخططات',
      ],
      [
        'Understanding Jeffrey Young’s questionnaire and interpreting results',
        'Comprendre le questionnaire de Jeffrey Young et interpréter ses résultats',
        'فهم استبيان جيفري يونغ وقراءة نتائجه',
      ],
      [
        'Psychological case formulation and schema therapy techniques',
        'Formulation du cas psychologique et techniques de thérapie des schémas',
        'صياغة الحالة النفسية وفنيات العلاج بالمخططات',
      ],
      [
        'Discussion of practice cases',
        'Étude et discussion de situations cliniques',
        'دراسة ومناقشة حالات تطبيقية',
      ],
    ],
    [],
    [
      [
        'Recorded teaching material',
        'Supports pédagogiques enregistrés',
        'مادة تعليمية مسجلة',
      ],
      [
        'Six-month supervision group mentioned in the original outline',
        'Groupe de supervision de six mois indiqué dans le plan initial',
        'مجموعة إشراف لمدة ستة أشهر وفق المحاور الأصلية',
      ],
      [
        'Books and references related to the subject',
        'Ouvrages et références sur le sujet',
        'كتب ومراجع متعلقة بالمادة',
      ],
    ],
    ['cbt-techniques-course', ACT_SLUG],
  ),
  outline(
    'learning-difficulties-course',
    [
      [
        'Assessment batteries for learning difficulties',
        'Batteries d’évaluation des difficultés d’apprentissage',
        'بطاريات مقاييس صعوبات التعلم',
      ],
      [
        'Writing and arithmetic assessment',
        'Évaluation de l’écriture et du calcul',
        'تقييم صعوبات الكتابة والحساب',
      ],
      [
        'Assessment of attention, concentration and hyperactivity',
        'Évaluation de l’attention, de la concentration et de l’hyperactivité',
        'تقييم تشتت الانتباه والتركيز وفرط الحركة',
      ],
      [
        'Review of the Rey figure, Patte Noire and other assessment tools',
        'Étude de la figure de Rey, de Patte Noire et d’autres outils d’évaluation',
        'دراسة اختبار صورة ري واختبار القدم السوداء وأدوات تقييم أخرى',
      ],
      [
        'Choosing support approaches in relation to assessment findings',
        'Choix des approches d’accompagnement en fonction de l’évaluation',
        'اختيار أساليب التكفّل المناسبة وفق نتائج التقييم',
      ],
    ],
    [
      [
        'Clinical, school and educational psychologists',
        'Psychologues cliniciens, scolaires et spécialistes de l’éducation',
        'الأخصائيون النفسانيون العياديون والمدرسيون والمتخصصون في التربية العلاجية',
      ],
    ],
    standardBenefits,
    [
      'child-psychology-diagnosis-intervention',
      'learning-difficulties-parents-teachers',
    ],
  ),
  outline(
    'child-psychology-diagnosis-intervention',
    [
      [
        'Child psychology and developmental psychopathology',
        'Psychologie de l’enfant et psychopathologie du développement',
        'علم نفس الطفل وعلم النفس المرضي للطفل',
      ],
      [
        'Psychological assessment and planning support for children',
        'Évaluation psychologique et préparation de programmes d’accompagnement',
        'الفحص النفسي وإعداد برامج التكفّل بالطفل',
      ],
      [
        'Free drawing, free play and psychodrama',
        'Dessin libre, jeu libre et psychodrame',
        'الرسم الحر واللعب الحر والسيكودراما',
      ],
      [
        'Suggestive stories and relaxation techniques for children',
        'Contes suggestifs et techniques de relaxation pour enfants',
        'القصة الإيحائية وفنيات الاسترخاء عند الأطفال',
      ],
      [
        'Practice with application examples',
        'Mises en pratique et exemples d’application',
        'تطبيقات عملية وأمثلة مباشرة',
      ],
    ],
    [psychologists],
    standardBenefits,
    ['learning-difficulties-course', 'effective-parenting-program'],
  ),
  outline(
    ACT_SOURCE_SLUG,
    [
      [
        'Theoretical concepts and psychological flexibility',
        'Concepts théoriques et flexibilité psychologique',
        'الأسس النظرية والمرونة النفسية',
      ],
      [
        'Case formulation and identifying therapeutic processes',
        'Formulation de cas et identification des processus thérapeutiques',
        'صياغة الحالة وتحديد العمليات العلاجية',
      ],
      [
        'Choosing ACT techniques for targeted processes',
        'Choix des techniques ACT selon les processus ciblés',
        'اختيار فنيات ACT وفق العمليات المستهدفة',
      ],
      [
        'Reviewing the illustrative cases and applying the model',
        'Étude des cas et mise en application du modèle',
        'مناقشة الحالات التطبيقية وتطبيق النموذج',
      ],
      [
        'Approaches to maintaining progress in the treatment plan',
        'Approches de maintien des acquis dans le plan thérapeutique',
        'أساليب الحفاظ على التحسن في الخطة العلاجية',
      ],
    ],
    [psychologists],
    standardBenefits,
    ['cbt-techniques-course', 'schema-therapy-course'],
  ),
  outline(
    'effective-parenting-program',
    [
      [
        'Prenatal stage: emotional and psychological changes',
        'Période prénatale : changements émotionnels et psychologiques',
        'مرحلة الحمل: التغيّرات الانفعالية والنفسية',
      ],
      [
        'Birth to two years: early developmental needs',
        'De la naissance à deux ans : besoins du développement précoce',
        'من الميلاد إلى سنتين: احتياجات النمو المبكر',
      ],
      [
        'Ages three to five: psychological and communication needs',
        'De trois à cinq ans : besoins psychologiques et communication',
        'من ثلاث إلى خمس سنوات: الاحتياجات النفسية والتواصل',
      ],
      [
        'Ages six to twelve: development and everyday support',
        'De six à douze ans : développement et accompagnement au quotidien',
        'من ست إلى اثنتي عشرة سنة: النمو والمرافقة اليومية',
      ],
      [
        'Ages twelve to eighteen: adolescence and family communication',
        'De douze à dix-huit ans : adolescence et communication familiale',
        'من اثنتي عشرة إلى ثماني عشرة سنة: المراهقة والتواصل الأسري',
      ],
      [
        'Cross-cutting topics: emotional intelligence, age-related challenges and communication',
        'Thèmes transversaux : intelligence émotionnelle, défis liés à l’âge et communication',
        'موضوعات مشتركة: الذكاء العاطفي ومشكلات المراحل العمرية والتواصل',
      ],
    ],
    [],
    [
      [
        'Interactive sessions and recorded lectures',
        'Séances interactives et cours enregistrés',
        'لقاءات تفاعلية ومحاضرات مسجلة',
      ],
      [
        'Teaching material and a group for activities and exercises',
        'Supports pédagogiques et groupe d’activités et d’exercices',
        'مادة علمية ومجموعة للأنشطة والتمارين',
      ],
    ],
    ['family-counselor-course', 'learning-difficulties-parents-teachers'],
  ),
  outline(
    'learning-difficulties-parents-teachers',
    [
      [
        'Understanding learning difficulties and the purpose of professional assessment',
        'Comprendre les difficultés d’apprentissage et le rôle de l’évaluation professionnelle',
        'فهم صعوبات التعلم ودور التقييم المهني',
      ],
      [
        'Writing, arithmetic, concentration and attention challenges',
        'Difficultés d’écriture, de calcul, de concentration et d’attention',
        'صعوبات الكتابة والحساب والتركيز والانتباه',
      ],
      [
        'Discussing tutoring and the roles of parents and teachers',
        'Réflexion sur le soutien scolaire et le rôle des parents et enseignants',
        'مناقشة الدروس الخصوصية ودور الأولياء والمعلمين',
      ],
      [
        'Educational support strategies in the home and classroom',
        'Stratégies d’accompagnement éducatif à la maison et en classe',
        'استراتيجيات المرافقة التربوية في البيت والقسم',
      ],
    ],
    [
      [
        'Parents, teachers and educational support professionals',
        'Parents, enseignants et professionnels de l’accompagnement éducatif',
        'الأولياء والمعلمون والمتخصصون في المرافقة التربوية',
      ],
    ],
    [],
    ['learning-difficulties-course', 'effective-parenting-program'],
  ),
] as const satisfies readonly ReviewedProgrammeOutline[];

export function getReviewedProgrammeOutline(
  slug: string,
): ReviewedProgrammeOutline | undefined {
  return reviewedProgrammeOutlines.find((entry) => entry.slug === slug);
}
