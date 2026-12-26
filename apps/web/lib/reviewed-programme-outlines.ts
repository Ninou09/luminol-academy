import type { Locale } from '@luminol/localization';
import { clinicalPathways, familyPathways } from './psychology-library';
import { luminolEvents, psychologyTeam } from './events';

type Translation = readonly [en: string, fr: string, ar: string];
type Localized<T> = Readonly<Record<Locale, T>>;

export type ReviewedProgrammeOutline = {
  slug: string;
  sourceKind: 'published-outline' | 'academy-event';
  sourceSlug: string;
  sourceHref: string;
  title: Localized<string>;
  summary: Localized<string>;
  modules: Localized<readonly string[]>;
  audience: Localized<readonly string[]>;
  benefits: Localized<readonly string[]>;
  instructor: Localized<string>;
  instructorHref?: string;
  learningFocus?: Localized<string>;
  discussionPrompt?: Localized<string>;
  paid?: boolean;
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

// Editorial reading guides help a prospective learner understand the verified
// topics. They are orientation questions, not additional advertised modules,
// clinical instructions, guaranteed skills or promised outcomes.
const readingGuides = {
  'cbt-techniques-course': {
    focus: [
      'The outline moves from the CBT model and types of beliefs to gathering information, organising an assessment and planning the structure of sessions. Study these ideas as a connected sequence rather than isolated techniques.',
      'Le plan relie le modèle TCC et les différents types de croyances au recueil d’informations, à l’évaluation et à la structuration des séances. Ces thèmes forment un parcours cohérent plutôt qu’un catalogue de techniques isolées.',
      'تربط المحاور نموذج العلاج المعرفي السلوكي وأنواع المعتقدات بجمع المعلومات والتقييم وتنظيم الجلسات. يمكن قراءة هذه الموضوعات بوصفها مسارًا مترابطًا، لا مجرد فنيات منفصلة.',
    ],
    prompt: [
      'Which of the topics in the outline are addressed through case discussions or supervised practice?',
      'Quels thèmes du programme sont abordés à travers des études de cas ou des mises en pratique supervisées ?',
      'ما الموضوعات التي تُدرَس في إطار مناقشة الحالات أو التطبيقات تحت الإشراف؟',
    ],
  },
  'eft-training-course': {
    focus: [
      'The syllabus separates the introduction to EFT and its distinction from TFT from the review of protocol steps and practice exercises. These are educational topics; the outline does not establish a treatment outcome for an individual.',
      'Le programme distingue l’introduction à l’EFT et sa différence avec la TFT de l’étude des étapes du protocole et des exercices. Ces thèmes sont pédagogiques et ne garantissent pas de résultat thérapeutique individuel.',
      'يميّز البرنامج بين مدخل تقنية EFT والفرق بينها وبين TFT، وبين دراسة مراحل البروتوكول والتدريبات. وهي موضوعات تعليمية لا تثبت نتيجة علاجية فردية.',
    ],
    prompt: [
      'How does the trainer distinguish the theoretical explanations from the supervised exercises, and how are the limits of the approach addressed?',
      'Comment la formatrice distingue-t-elle les explications théoriques des exercices supervisés et aborde-t-elle les limites de l’approche ?',
      'كيف تميّز المدرّبة بين الشرح النظري والتدريبات تحت الإشراف؟ وكيف تُناقَش حدود المقاربة؟',
    ],
  },
  'marriage-counseling-course': {
    focus: [
      'The published topics progress from the characteristics of couple relationships and communication to assessment, interview boundaries and planning professional support. The distinction between counselling and therapy is an important part of the syllabus.',
      'Les thèmes publiés vont des caractéristiques du couple et de la communication à l’évaluation, au cadre de l’entretien et à la planification de l’accompagnement. La distinction entre conseil et thérapie fait partie intégrante du programme.',
      'تنتقل الموضوعات المنشورة من خصائص العلاقة الزوجية والتواصل إلى التقييم وضوابط المقابلة وتخطيط المرافقة المهنية. ويشكّل التمييز بين الإرشاد والعلاج محورًا مهمًا في التكوين.',
    ],
    prompt: [
      'How are communication assessment, professional boundaries and the distinction between counselling and therapy addressed in the training?',
      'Comment la formation aborde-t-elle l’évaluation de la communication, le cadre professionnel et la distinction entre conseil et thérapie ?',
      'كيف يعالج التكوين تقييم التواصل والضوابط المهنية والتمييز بين الإرشاد والعلاج؟',
    ],
  },
  'family-counselor-course': {
    focus: [
      'The original outline treats couple, parental and wider family relationships as distinct contexts. The emphasis is on understanding each context and studying assessment, interview and solution-oriented approaches.',
      'Le plan d’origine distingue les relations conjugales, parentales et familiales au sens large. Il met l’accent sur la compréhension de chaque contexte et l’étude de l’évaluation, de l’entretien et des approches orientées vers les solutions.',
      'يميز المنهج الأصلي بين العلاقات الزوجية والوالدية والأسرية الأوسع. ويركز على فهم كل سياق ودراسة التقييم والمقابلات والمقاربات الموجّهة نحو الحلول.',
    ],
    prompt: [
      'How are the three relationship contexts distinguished in practical examples, and which audience prerequisites apply?',
      'Comment les exemples pratiques distinguent-ils les trois contextes relationnels et quels prérequis s’appliquent aux participants ?',
      'كيف تميّز الأمثلة التطبيقية بين السياقات العلائقية الثلاثة؟ وما شروط الالتحاق الخاصة بكل فئة؟',
    ],
  },
  'schema-therapy-course': {
    focus: [
      'Understanding the theoretical framework and cognitive schemas provides context for the published topics on Young’s questionnaire, psychological case formulation and discussion of practice cases.',
      'La compréhension du cadre théorique et des schémas cognitifs éclaire les thèmes annoncés sur le questionnaire de Young, la formulation de cas et la discussion de situations cliniques.',
      'يساعد فهم الإطار النظري والمخططات المعرفية على وضع موضوعات استبيان يونغ وصياغة الحالة النفسية ومناقشة الحالات التطبيقية في سياقها.',
    ],
    prompt: [
      'What prior learning is recommended before the questionnaire and case-formulation portions of the syllabus?',
      'Quels acquis sont recommandés avant les parties consacrées au questionnaire et à la formulation de cas ?',
      'ما المعارف السابقة الموصى بها قبل المحاور المتعلقة بالاستبيان وصياغة الحالة؟',
    ],
  },
  'learning-difficulties-course': {
    focus: [
      'This outline for psychologists groups assessment batteries by writing, arithmetic and attention-related difficulties, links them with other named assessment instruments, and considers the relationship between findings and professional support.',
      'Ce plan destiné aux psychologues regroupe les batteries d’évaluation par difficultés d’écriture, de calcul et d’attention, les relie à d’autres outils cités et aborde le rapport entre les résultats et l’accompagnement professionnel.',
      'يجمع هذا المنهج الموجّه للأخصائيين النفسانيين بطاريات قياس صعوبات الكتابة والحساب والانتباه، ويربطها بأدوات تقييم أخرى مذكورة فيه، ويتناول العلاقة بين النتائج والتكفّل المهني.',
    ],
    prompt: [
      'Which assessment instruments are covered theoretically, and which are discussed through supervised examples?',
      'Quels instruments d’évaluation sont étudiés sur le plan théorique et lesquels font l’objet d’exemples supervisés ?',
      'ما أدوات التقييم التي تُدرَس نظريًا، وما الأدوات التي تُناقَش عبر أمثلة تحت الإشراف؟',
    ],
  },
  'child-psychology-diagnosis-intervention': {
    focus: [
      'The source links development and child psychopathology to psychological assessment and planning support, before presenting drawing, play, group role activities and relaxation as named study topics.',
      'La source relie le développement et la psychopathologie de l’enfant à l’évaluation et à la préparation de l’accompagnement, puis présente le dessin, le jeu, les activités de rôle et la relaxation comme thèmes d’étude.',
      'يربط المصدر النمو وعلم النفس المرضي للطفل بالفحص النفسي وإعداد برامج التكفّل، ثم يعرض الرسم واللعب والأنشطة التمثيلية والاسترخاء بوصفها موضوعات للدراسة.',
    ],
    prompt: [
      'How are developmental context, age-appropriate assessment and professional responsibilities distinguished in the examples?',
      'Comment les exemples distinguent-ils le contexte du développement, l’évaluation adaptée à l’âge et les responsabilités professionnelles ?',
      'كيف تميّز الأمثلة بين سياق النمو والتقييم المناسب للعمر والمسؤوليات المهنية؟',
    ],
  },
  'act-therapy-techniques-course': {
    focus: [
      'The original outline puts psychological flexibility, case formulation and the choice of approaches in a common learning framework. It includes illustrative case discussions; current cohort details still need confirmation.',
      'Le plan d’origine réunit la flexibilité psychologique, la formulation de cas et le choix des approches dans un même cadre pédagogique. Il prévoit des discussions de cas illustratifs ; les modalités de la prochaine cohorte restent à confirmer.',
      'يجمع المنهج الأصلي المرونة النفسية وصياغة الحالة واختيار المقاربات ضمن إطار تعليمي واحد. ويتضمن مناقشة حالات توضيحية، مع ضرورة تأكيد شروط الفوج القادم.',
    ],
    prompt: [
      'How does the training connect the theoretical framework to its illustrative case discussions?',
      'Comment la formation relie-t-elle son cadre théorique aux discussions de cas illustratifs ?',
      'كيف يربط التكوين الإطار النظري بمناقشة الحالات التوضيحية؟',
    ],
  },
  'effective-parenting-program': {
    focus: [
      'The programme is organised into developmental stages, from the prenatal period to adolescence, with cross-cutting communication and emotional-intelligence themes. The original catalogue and entry criteria are inconsistent about who can attend, so confirm eligibility before applying.',
      'Le programme est organisé par étapes du développement, de la période prénatale à l’adolescence, avec des thèmes transversaux de communication et d’intelligence émotionnelle. Le catalogue initial et les critères d’admission étant contradictoires, vérifiez l’admissibilité avant toute demande.',
      'ينظّم البرنامج مراحل النمو من الحمل إلى المراهقة، مع موضوعات مشتركة حول التواصل والذكاء العاطفي. ولوجود اختلاف بين وصف المنهج وشروط الالتحاق الأصلية، يُرجى التأكد من أهلية المشاركة قبل تقديم الطلب.',
    ],
    prompt: [
      'Can a parent join a single developmental stage, or is attendance intended for the full educational programme?',
      'Un parent peut-il suivre une seule étape du développement ou la participation concerne-t-elle l’ensemble du programme éducatif ?',
      'هل يمكن للولي المشاركة في مرحلة واحدة من مراحل النمو، أم يلزم الالتحاق بالبرنامج التربوي كاملًا؟',
    ],
  },
  'learning-difficulties-parents-teachers': {
    focus: [
      'This outline focuses on understanding learning difficulties and the roles of the family and classroom. It is separate from the clinical assessment course aimed at psychologists; learning support should not be confused with a clinical diagnosis.',
      'Ce plan se concentre sur la compréhension des difficultés d’apprentissage et les rôles de la famille et de la classe. Il se distingue de la formation à l’évaluation clinique destinée aux psychologues ; l’accompagnement scolaire ne doit pas être confondu avec un diagnostic clinique.',
      'يركّز هذا المنهج على فهم صعوبات التعلم ودور الأسرة والقسم. وهو منفصل عن التكوين المتعلق بالتقييم العيادي الموجّه للأخصائيين النفسانيين؛ فالمرافقة التربوية ليست تشخيصًا عياديًا.',
    ],
    prompt: [
      'What distinction does the course make between classroom or family support and assessment by a qualified professional?',
      'Comment le programme distingue-t-il le soutien familial ou scolaire de l’évaluation par un professionnel qualifié ?',
      'كيف يميّز البرنامج بين المرافقة الأسرية أو المدرسية والتقييم الذي يجريه مختص مؤهل؟',
    ],
  },
} as const satisfies Readonly<
  Record<string, { focus: Translation; prompt: Translation }>
>;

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
  const guide = readingGuides[sourceSlug as keyof typeof readingGuides];
  if (!guide) throw new Error(`Missing reviewed reading guide: ${sourceSlug}`);
  return {
    sourceKind: 'published-outline',
    slug: canonicalReviewedProgrammeSlug(sourceSlug),
    sourceSlug,
    sourceHref: `https://luminolacademy.nl/${sourceSlug}`,
    title: pathway.title,
    summary: pathway.summary,
    modules: lists(modules),
    audience: lists(audience),
    benefits: lists(benefits),
    instructor,
    instructorHref: '/about/founder',
    learningFocus: localized(guide.focus),
    discussionPrompt: localized(guide.prompt),
    relatedSlugs: relatedSlugs.map(canonicalReviewedProgrammeSlug),
  };
}

function academyEventProgramme(): ReviewedProgrammeOutline {
  // The academy’s existing event schedule (CRM export, 15 November 2026) is the
  // source for the named training and instructor. The older Arabic catalogue
  // does not contain a detailed outline; do not make one up.
  // General academic context only: APA Dictionary of Psychology, hypnosis;
  // https://dictionary.apa.org/hypnosis (reviewed 2026-12-26).
  const event = luminolEvents.find((entry) => entry.id === 'self-hypnosis');
  const presenter = psychologyTeam.find((member) => member.id === 'linda');
  if (!event || !presenter)
    throw new Error('Missing governed self-hypnosis programme');
  return {
    slug: event.id,
    sourceKind: 'academy-event',
    sourceSlug: event.id,
    sourceHref: '/events#event-self-hypnosis',
    title: event.title,
    summary: localized([
      'Discover the academy’s self-hypnosis training, presented by Linda Guesmi. Request the official syllabus and information about the next group directly from our team.',
      'Découvrez la formation en auto-hypnose de l’académie, animée par Linda Guesmi. Demandez à notre équipe le programme officiel et les informations sur la prochaine cohorte.',
      'اكتشف تكوين التنويم الإيحائي الذاتي في الأكاديمية، الذي تقدّمه ليندا قاسمي. اطلب من فريقنا المحاور الرسمية ومعلومات الفوج القادم.',
    ]),
    modules: lists([]),
    audience: lists([]),
    benefits: lists([]),
    instructor: presenter.name,
    paid: !event.free,
    learningFocus: localized([
      'For academic context, self-hypnosis refers to the self-directed use of hypnotic procedures, which involve focused attention and responsiveness to suggestion. It is important to distinguish general education from clinical hypnotherapy. The Academy has confirmed the title and trainer; the detailed syllabus and prerequisites still require confirmation.',
      'À titre de contexte académique, l’auto-hypnose désigne l’utilisation autonome de procédés hypnotiques, qui mobilisent l’attention focalisée et la réponse à la suggestion. Il importe de distinguer l’information générale de l’hypnothérapie clinique. L’académie a confirmé le titre et la formatrice ; le programme détaillé et les prérequis restent à confirmer.',
      'في السياق الأكاديمي، يشير التنويم الإيحائي الذاتي إلى استخدام الفرد لإجراءات التنويم الإيحائي بنفسه، والتي تتعلق بتركيز الانتباه والاستجابة للإيحاء. ومن المهم التمييز بين التثقيف العام والعلاج بالتنويم الإيحائي في السياق العيادي. أكدت الأكاديمية عنوان التكوين واسم المدرّبة؛ أما المحاور التفصيلية وشروط الالتحاق فتحتاج إلى تأكيد.',
    ]),
    discussionPrompt: localized([
      'Ask how the educational scope, professional boundaries, safety considerations and supervision are explained. Request the official syllabus, eligibility, format, length and fee before applying.',
      'Demandez comment sont abordés le périmètre pédagogique, le cadre professionnel, la sécurité et la supervision. Vérifiez le programme officiel, les conditions d’admission, le format, la durée et les frais avant toute inscription.',
      'استفسر عن كيفية توضيح نطاق التكوين والحدود المهنية واعتبارات السلامة والإشراف. واطلب المحاور الرسمية وشروط المشاركة وصيغة التكوين ومدته ورسومه قبل التسجيل.',
    ]),
    relatedSlugs: [ACT_SLUG, 'cbt-techniques-course'],
  };
}

const shortTermEvent = luminolEvents.find(
  (entry) => entry.id === 'short-term-therapies',
);
if (!shortTermEvent)
  throw new Error('Missing governed short-term therapies programme');
// Background reading: WHO mhGAP evidence centre, Brief structured psychological
// interventions; https://www.who.int/teams/mental-health-and-substance-use/treatment-care/mental-health-gap-action-programme/evidence-centre/anxiety/brief-structured-psychological-interventions
// Reviewed 2026-12-26. Educational context, not a claim about this syllabus.
export const shortTermProgramme: ReviewedProgrammeOutline = {
  slug: shortTermEvent.id,
  sourceKind: 'academy-event',
  sourceSlug: shortTermEvent.id,
  sourceHref: '/events#event-short-term-therapies',
  title: shortTermEvent.title,
  summary: localized([
    'A listed professional training in short-term therapies. The next group is accepting expressions of interest; the academy will confirm the session date, delivery format and participation details.',
    'Une formation professionnelle annoncée sur les thérapies brèves. Les manifestations d’intérêt sont ouvertes ; l’académie confirmera la date, la modalité et les conditions de participation.',
    'تكوين مهني معلَن في العلاجات قصيرة المدى. يمكن تسجيل الاهتمام بالفوج القادم، وتؤكّد الأكاديمية موعد الدورة وصيغة التقديم وشروط المشاركة.',
  ]),
  modules: lists([]),
  audience: lists([]),
  benefits: lists([]),
  instructor,
  instructorHref: '/about/founder',
  paid: true,
  learningFocus: localized([
    'As academic context, brief psychological interventions can have a structured, focused format, with their suitability depending on the approach and the person’s needs. Brief does not mean a guaranteed result in a fixed number of sessions. The Academy’s official teaching outline and admission requirements remain to be confirmed.',
    'À titre de contexte académique, les interventions psychologiques brèves peuvent suivre un format structuré et ciblé ; leur pertinence dépend de l’approche et des besoins de la personne. La brièveté ne garantit aucun résultat en un nombre donné de séances. Les axes officiels de la formation et les conditions d’admission restent à confirmer.',
    'في السياق الأكاديمي، قد تُقدَّم التدخلات النفسية قصيرة المدى في إطار منظّم ومحدّد الأهداف، وتختلف ملاءمتها باختلاف المقاربة واحتياجات الفرد. ولا تعني قِصَر المدة ضمان نتيجة خلال عدد محدد من الجلسات. تبقى المحاور الرسمية للتكوين وشروط الالتحاق بحاجة إلى تأكيد.',
  ]),
  discussionPrompt: localized([
    'Ask which approaches are covered, how their scope and limitations are discussed, and whether case discussion or supervised learning is included. Confirm the next cohort, hours, format and fee.',
    'Demandez quelles approches sont étudiées, comment leur champ d’application et leurs limites sont présentés, et si des discussions de cas ou une supervision sont prévues. Confirmez la prochaine cohorte, les heures, la modalité et le tarif.',
    'استفسر عن المقاربات التي يشملها التكوين وكيف تُعرض مجالات تطبيقها وحدودها، وما إذا كانت مناقشة الحالات أو التعلّم تحت الإشراف ضمنه. وأكّد موعد الفوج القادم والساعات والصيغة والرسوم.',
  ]),
  relatedSlugs: [ACT_SLUG, 'cbt-techniques-course'],
};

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
  academyEventProgramme(),
] as const satisfies readonly ReviewedProgrammeOutline[];

export function getReviewedProgrammeOutline(
  slug: string,
): ReviewedProgrammeOutline | undefined {
  return reviewedProgrammeOutlines.find((entry) => entry.slug === slug);
}
