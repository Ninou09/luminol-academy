import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';
import { resolveSupportNavigation } from './assistant-support-navigation';
import { founderPath, founderTeachingLanguageCopy } from './founder';
import {
  reviewedProgrammeOutlines,
  reviewedProgrammePath,
  shortTermProgramme,
  type ReviewedProgrammeOutline,
} from './reviewed-programme-outlines';

/** Deterministic, narrow public-site skills. These have no mutable tools, no
 * credentials, no arbitrary URLs and no outside knowledge. The model remains
 * available for open-ended educational support. */
export type AssistantSkill = {
  id:
    | 'compare-programmes'
    | 'syllabus-guide'
    | 'course-orientation'
    | 'learning-resources'
    | 'support-navigation';
  text: string;
  pages: string[];
};

const courseAnchor =
  /\b(course|courses|programme|programmes|program|programs|training|enrol|enroll|register|formation|formations|cours|inscription)\b|دوره|دورات|تكوين|برنامج|برامج|التسجيل/u;
const comparison =
  /\b(compare|comparison|difference|vs|versus|comparer|comparez|comparaison|difference|differences|plutot)\b|قارن|مقارنه|الفرق|افضل بين/u;
const outline =
  /\b(modules?|syllabus|topics?|covers?|covered|curriculum|what will i learn|contenu|sommaire|themes?|axes|aborde\w*|apprendr\w*)\b|المحاور|محاور|المحتوي|محتوي|ماذا ساتعلم|ماذا اتعلم|المواضيع/u;
const choice =
  /\b(recommend\w*|which|choose|pick|recommendation|conseill\w*|choisir|quelle|quel|orient\w*)\b|انصح|تنصح|اختار|اختيار|اي دوره|اي برنامج|اي تكوين/u;
const academyAnchor =
  /\b(luminol|academy|academie|library|bibliotheque)\b|لومينول|الاكاديميه|المكتبه|مكتبه/u;
const resource =
  /\b(worksheets?|handouts?|printable|visual resources|psychology library|ressources visuelles|fiches|supports pedagogiques|bibliotheque)\b|اوراق عمل|بطاقات تعليميه|مواد تعليميه|المكتبه النفسيه|موارد بصريه/u;

/** Identify explicit teaching-language constraints on a course choice. An
 * explicit request about the answer language is not a teaching preference. */
function requestedTeachingLanguage(text: string): Locale | null {
  const answerLanguage =
    /\b(?:answer|reply|respond|explain) (?:to me )?in (?:english|french|arabic)\b|\b(?:reponds?|repondez|explique) (?:moi )?en (?:anglais|francais|arabe)\b|(?:اجب|رد|اشرح)(?: لي)? بال(?:انجليزيه|فرنسيه|عربيه)/u;
  if (answerLanguage.test(text)) return null;
  const english =
    /\b(?:in english|english taught|taught in english|en anglais)\b|بال(?:لغه )?الانجليزيه|بالانجليزيه/u.test(
      text,
    );
  const french =
    /\b(?:in french|french taught|taught in french|en francais)\b|بال(?:لغه )?الفرنسيه|بالفرنسيه/u.test(
      text,
    );
  const arabic =
    /\b(?:in arabic|arabic taught|taught in arabic|en arabe)\b|بال(?:لغه )?العربيه|بالعربيه/u.test(
      text,
    );
  const requested = (
    [
      ['en', english],
      ['fr', french],
      ['ar', arabic],
    ] as const
  ).filter(([, match]) => match);
  return requested.length === 1 ? requested[0]![0] : null;
}

const published = [...reviewedProgrammeOutlines, shortTermProgramme];
const aliases: Record<string, readonly string[]> = {
  'cbt-techniques-course': ['cbt', 'tcc', 'العلاج المعرفي السلوكي'],
  'eft-training-course': ['eft', 'تحرير المشاعر'],
  'schema-therapy-course': [
    'schema therapy',
    'therapie des schemas',
    'العلاج بالمخططات',
  ],
  'acceptance-commitment-therapy-act': [
    'act',
    'acceptance and commitment therapy',
    'التقبل والالتزام',
    'العلاج بالتقبل والالتزام',
  ],
  'marriage-counseling-course': [
    'couples counselling',
    'couples counseling',
    'conseil conjugal',
    'الارشاد الزواجي',
  ],
  'family-counselor-course': [
    'family counselling',
    'family counseling',
    'conseil familial',
    'الارشاد الاسري',
  ],
  'child-psychology-diagnosis-intervention': [
    'child psychology',
    'psychologie de l enfant',
    'علم نفس الطفل',
  ],
  'learning-difficulties-course': [
    'learning difficulties assessment',
    'difficultes d apprentissage evaluation',
    'صعوبات التعلم التشخيص',
  ],
  'effective-parenting-program': [
    'effective parenting',
    'parentalite efficace',
    'الوالديه الفعاله',
  ],
  'learning-difficulties-parents-teachers': [
    'parents and teachers',
    'parents et enseignants',
    'الاولياء والمعلمين',
  ],
  'self-hypnosis': ['self hypnosis', 'auto hypnose', 'التنويم الذاتي'],
  'short-term-therapies': [
    'short term therapies',
    'therapies breves',
    'العلاجات قصيره المدي',
  ],
};

export function matchingReviewedProgrammes(
  question: string,
): ReviewedProgrammeOutline[] {
  const text = normaliseQuestion(question);
  if (!courseAnchor.test(text)) return [];
  return published.filter((entry) => {
    const slug = reviewedProgrammePath(entry.slug).split('/').at(-1) ?? '';
    return [...Object.values(entry.title), ...(aliases[slug] ?? [])].some(
      (alias) => ` ${text} `.includes(` ${normaliseQuestion(alias)} `),
    );
  });
}

/** Treat a named programme's published curriculum as educational information,
 * never as permission to assess a visitor or someone they mention. */
export function isPublishedSyllabusQuestion(question: string): boolean {
  const text = normaliseQuestion(question);
  return (
    matchingReviewedProgrammes(question).length === 1 &&
    outline.test(text) &&
    !/\b(?:my|me|mine|myself|your diagnosis|our child|our son|our daughter|i have|i feel|i am|should i|what treatment|what medicine|prescri\w*|medication|dosage|symptoms?|diagnose|diagnose me|diagnose my|mon|ma|mes|moi|pour moi|j ai|je suis|traitement|medicament|ordonnance)\b|حاله|حالتي|شخصني|شخص حالتي|ما علاج|علاجي|دواء|جرعه|اعراضي|اعاني|اشعر|طفلي|ابني|ابنتي/u.test(
      text,
    )
  );
}

const followUp = {
  en: 'Ask the academy to confirm the next cohort, teaching language, admission requirements and fees. A published outline is not a confirmed enrolment.',
  fr: 'Confirmez auprès de l’académie la prochaine session, sa langue, les conditions d’admission et les tarifs. Un programme publié ne constitue pas une inscription confirmée.',
  ar: 'أكّد مع الأكاديمية الفوج القادم ولغة التدريس وشروط القبول والرسوم. نشر محاور البرنامج لا يعني تأكيد التسجيل.',
};

function state(entry: ReviewedProgrammeOutline, locale: Locale) {
  return `${entry.title[locale]}: ${entry.summary[locale]}`;
}

function paths(entries: readonly ReviewedProgrammeOutline[]) {
  return entries.map(({ slug }) => reviewedProgrammePath(slug));
}

const goalGroups = [
  {
    test: /\b(child psychology|child development|psychologie de l enfant|developpement de l enfant|learning difficulties|difficultes d apprentissage)\b|علم نفس الطفل|نمو الطفل|صعوبات التعلم/u,
    slugs: [
      'child-psychology-diagnosis-intervention',
      'learning-difficulties-course',
    ],
  },
  {
    test: /\b(couples|marriage|family counselling|family counseling|conjugal|couple|conseil familial)\b|الارشاد الزواجي|الارشاد الاسري|العلاقات الاسريه/u,
    slugs: ['marriage-counseling-course', 'family-counselor-course'],
  },
  {
    test: /\b(parenting|parentalite|parents and teachers|parents et enseignants)\b|الوالديه|الاولياء والمعلمين|تربيه الاطفال/u,
    slugs: [
      'effective-parenting-program',
      'learning-difficulties-parents-teachers',
    ],
  },
] as const;

function syllabusFor(
  entry: ReviewedProgrammeOutline,
  locale: Locale,
): AssistantSkill {
  const examples = entry.modules[locale].slice(0, 4);
  const label = {
    en: 'Examples of published topics',
    fr: 'Exemples de thèmes publiés',
    ar: 'أمثلة على المحاور المنشورة',
  }[locale];
  const unavailable = {
    en: 'A detailed syllabus is not published yet.',
    fr: 'Le programme détaillé n’est pas encore publié.',
    ar: 'لم تُنشر المحاور التفصيلية بعد.',
  }[locale];
  return {
    id: 'syllabus-guide',
    text: `${state(entry, locale)} ${examples.length ? `${label}: ${examples.join(' · ')}.` : unavailable} ${followUp[locale]}`,
    pages: paths([entry]),
  };
}

/** Recognise a narrow syllabus follow-up about a single previously mentioned
 * public course. The caller must pass a safe preceding USER turn only. */
export function resolveAssistantFollowUp(
  question: string,
  previousUserQuestion: string,
  locale: Locale,
): AssistantSkill | null {
  const text = normaliseQuestion(question);
  const followup =
    /^(?:and )?(?:what are (?:its|the|this course s) (?:modules|topics)|what (?:does it|does this course) cover|what will i learn in it)$|^(?:et )?(?:quels sont (?:ses|les) (?:modules|themes)|quel est son contenu|ses modules)$|^(?:و)?ما (?:محاورها|محاوره|هي محاورها|هي محاوره|المحاور|محتواها|محتواه)$/u;
  if (!followup.test(text)) return null;
  const previous = normaliseQuestion(previousUserQuestion);
  if (
    comparison.test(previous) ||
    /\b(?:or|versus|another|others?|autres?)\b/u.test(previous) ||
    /\bou\b/iu.test(previousUserQuestion.normalize('NFC')) ||
    /(?:^| )(?:او|اخري|اخر)(?: |$)/u.test(previous)
  )
    return null;
  // No contextual inference from personal/family health descriptions.
  if (
    /\b(?:my|our) (?:child|son|daughter|symptoms?|diagnosis|condition|patient|client)\b|\b(?:mon|ma|mes|notre|nos) (?:enfant|fils|fille|symptome|symptomes|diagnostic|patient|cliente)\b|طفلي|ابني|ابنتي|اعراضي|حاله ابني|حاله ابنتي/u.test(
      previous,
    )
  )
    return null;
  const entries = matchingReviewedProgrammes(previousUserQuestion);
  return entries.length === 1 ? syllabusFor(entries[0]!, locale) : null;
}

export function resolveAssistantSkill(
  question: string,
  locale: Locale,
): AssistantSkill | null {
  const support = resolveSupportNavigation(question, locale);
  if (support) return support;
  const text = normaliseQuestion(question);
  // Merely requesting general knowledge about a therapy is not a course enquiry.
  const matches = matchingReviewedProgrammes(question);
  if (comparison.test(text) && matches.length === 2) {
    const intro = {
      en: 'Here is how the published learning outlines differ.',
      fr: 'Voici les différences entre les axes pédagogiques publiés.',
      ar: 'إليك الفرق بين المحاور التعليمية المنشورة.',
    }[locale];
    return {
      id: 'compare-programmes',
      text: `${intro}\n\n${matches.map((e) => [state(e, locale), e.learningFocus?.[locale]].filter(Boolean).join(' ')).join('\n\n')}\n\n${followUp[locale]}`,
      pages: paths(matches),
    };
  }
  if (outline.test(text) && matches.length === 1)
    return syllabusFor(matches[0]!, locale);
  if (
    choice.test(text) &&
    courseAnchor.test(text) &&
    !comparison.test(text) &&
    matches.length <= 1
  ) {
    const goal = goalGroups.find((g) => g.test.test(text));
    const entries =
      goal?.slugs
        .map((slug) => published.find((e) => e.slug === slug))
        .filter((e): e is ReviewedProgrammeOutline => Boolean(e)) ?? matches;
    if (entries.length) {
      const language = requestedTeachingLanguage(text);
      const allFounderLed = entries.every(
        (entry) => entry.instructorHref === founderPath,
      );
      if (language === 'en' && allFounderLed) {
        const unavailable = {
          en: 'Among the reviewed courses matching this learning goal, I have no confirmed English-taught match.',
          fr: 'Parmi les formations étudiées qui correspondent à cet objectif, je n’ai aucune formation dispensée en anglais confirmée.',
          ar: 'من بين البرامج المنشورة التي تناسب هذا الهدف، لا يوجد خيار مؤكد للتدريس بالإنجليزية.',
        }[locale];
        return {
          id: 'course-orientation',
          text: `${unavailable} ${founderTeachingLanguageCopy[locale].answer} ${followUp[locale]}`,
          pages: ['/contact', '/programmes'],
        };
      }
      const languageFact =
        language && allFounderLed
          ? ` ${founderTeachingLanguageCopy[locale].answer}`
          : '';
      const intro = {
        en: 'For that learning goal, start by comparing these published outlines.',
        fr: 'Pour cet objectif d’apprentissage, commencez par comparer ces programmes publiés.',
        ar: 'لهذا الهدف التعليمي، ابدأ بمقارنة هذه المحاور المنشورة.',
      }[locale];
      return {
        id: 'course-orientation',
        text: `${intro}${languageFact}\n\n${entries.map((e) => state(e, locale)).join('\n\n')}\n\n${followUp[locale]}`,
        pages: paths(entries),
      };
    }
  }
  if (
    resource.test(text) &&
    (courseAnchor.test(text) || academyAnchor.test(text))
  ) {
    const text = {
      en: 'The Psychology Library has published learning topics and visual educational resources. Browse the visual atlas for learning and discussion materials. They are educational, not personal diagnostic or treatment tools; ask the team about access to specific course materials.',
      fr: 'La Bibliothèque de psychologie présente des thèmes d’apprentissage et des ressources visuelles pédagogiques. Explorez l’atlas visuel pour les supports d’étude et de discussion. Ce sont des ressources éducatives, pas des outils de diagnostic ou de traitement personnel ; l’équipe peut confirmer l’accès aux supports de formation.',
      ar: 'تضم المكتبة النفسية موضوعات تعليمية منشورة وموارد بصرية. استكشف الأطلس البصري للمواد التعليمية والمناقشة. هي موارد تعليمية وليست أدوات للتشخيص أو العلاج الفردي؛ اسأل الفريق عن إتاحة مواد الدورة المحددة.',
    }[locale];
    return {
      id: 'learning-resources',
      text,
      pages: ['/psy-library/visual-resources', '/psy-library'],
    };
  }
  return null;
}
