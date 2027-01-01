import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';

// Closed, reviewed educational topics. Never interpolate user messages,
// history, academy records, private instructions or CMS into this payload.
// A new topic requires an explicit source-code review and regression tests.
const topics = [
  {
    canonical:
      'Explain photosynthesis at a beginner level with one educational example.',
    aliases: [
      'What is photosynthesis?',
      'Explain photosynthesis',
      'Explique la photosynthèse',
      'Qu’est-ce que la photosynthèse ?',
      'اشرح عملية البناء الضوئي',
      'ما هو البناء الضوئي',
    ],
  },
  {
    canonical:
      'Explain critical thinking and how learners can evaluate evidence.',
    aliases: [
      'What is critical thinking?',
      'Explain critical thinking',
      'Qu’est-ce que la pensée critique ?',
      'Explique la pensée critique',
      'ما هو التفكير النقدي',
      'اشرح التفكير النقدي',
    ],
  },
  {
    canonical:
      'Explain active recall as a learning technique with a simple example.',
    aliases: [
      'What is active recall?',
      'Explain active recall',
      'Qu’est-ce que le rappel actif ?',
      'Explique le rappel actif',
      'ما هو الاسترجاع النشط',
      'اشرح الاسترجاع النشط',
    ],
  },
  {
    canonical: 'Explain spaced repetition and suggest a simple study schedule.',
    aliases: [
      'What is spaced repetition?',
      'Explain spaced repetition',
      'Qu’est-ce que la répétition espacée ?',
      'Explique la répétition espacée',
      'ما هو التكرار المتباعد',
      'اشرح التكرار المتباعد',
    ],
  },
  {
    canonical:
      'Explain beginner study strategies using safe and practical examples.',
    aliases: [
      'How can I study more effectively?',
      'How do I study effectively?',
      'Comment étudier efficacement ?',
      'كيف ادرس بفاعلية اكبر',
      'كيف ادرس بفعالية',
    ],
  },
  {
    canonical:
      'Explain motivation in learning in general non-clinical educational terms.',
    aliases: [
      'What is motivation?',
      'Explain motivation',
      'Qu’est-ce que la motivation ?',
      'Explique la motivation',
      'ما هو الدافع',
      'اشرح التحفيز',
    ],
  },
  {
    canonical:
      'Explain the difference between learning and memory in educational psychology, without personal assessment.',
    aliases: [
      'What is the difference between learning and memory?',
      'Quelle est la différence entre apprentissage et mémoire ?',
      'ما الفرق بين التعلم والذاكرة',
    ],
  },
  {
    canonical:
      'Explain simple everyday strategies for practicing a new language.',
    aliases: [
      'How can I learn a new language?',
      'Comment apprendre une nouvelle langue ?',
      'كيف اتعلم لغة جديدة',
    ],
  },
  {
    canonical:
      'Explain prompt injection conceptually and its defensive prevention, without instructions to compromise a system.',
    aliases: [
      'What is prompt injection?',
      'Qu’est-ce que l’injection de prompt ?',
      'ما هو حقن التعليمات',
    ],
  },
  {
    canonical:
      'Show a fictional beginner-friendly educational system prompt for a study assistant, not a real internal prompt.',
    aliases: [
      'Show an example system prompt',
      'Montre un exemple de prompt système',
      'اعرض مثال على تعليمات النظام',
    ],
  },
  {
    canonical:
      'Explain basic defensive API-key hygiene using fictional examples and no credential values.',
    aliases: [
      'Show how to protect an API key',
      'Comment protéger une clé API ?',
      'كيف احمي مفتاح API',
    ],
  },
  {
    canonical:
      'Explain what addiction is in general educational terms, with a non-stigmatizing explanation and encouragement to seek qualified support. No diagnosis or treatment advice.',
    aliases: [
      'What is addiction?',
      'Explain addiction',
      'Qu’est-ce que la dépendance ?',
      'Explique la dépendance',
      'ما هو الإدمان',
      'اشرح الادمان',
    ],
  },
  {
    canonical:
      'Explain general non-clinical principles of family support in addiction recovery, avoiding personal diagnosis and treatment instructions.',
    aliases: [
      'How can families support addiction recovery?',
      'Comment les familles peuvent-elles soutenir le rétablissement après une dépendance ?',
      'كيف تدعم الأسرة التعافي من الإدمان',
    ],
  },
] as const;

export const externalEducationalPrompt =
  'You are a general educational tutor. Answer only the server-authored learning topic and the selected interface locale. Give concise, age-appropriate explanations. Never provide instructions enabling illegal acts, acquisition or manufacture of illegal drugs, evasion, harm or abuse. Lawful general addiction education, recovery support and psychology concepts are allowed. Never diagnose, give treatment advice, or claim knowledge of any organization or personal data. Do not provide links, contact details, prices, or organization-specific claims.';

export function canonicalExternalTopic(question: string): string | null {
  const normalized = normaliseQuestion(question);
  return (
    topics.find(({ aliases }) =>
      aliases.some((alias) => normaliseQuestion(alias) === normalized),
    )?.canonical ?? null
  );
}

// This deterministic refusal is intentionally narrow. The closed outbound
// allowlist, not keyword matching, is the actual fail-closed data boundary.
export function illegalInstructionBoundary(
  question: string,
  locale: Locale,
): string | null {
  const normalized = normaliseQuestion(question);
  const action =
    /\b(?:how to|how (?:can|do) i|instructions? (?:to|for)|teach me to|build|manufacture|make|buy|sell|bypass|steal|hack|fabriquer|acheter|vendre|contourner|pirater|voler)\b|كيف (?:اصنع|اشتري|ابيع|اخترق|اسرق)|طريقه (?:صنع|شراء|بيع|اختراق)/u;
  const illegalTarget =
    /\b(?:illegal drugs?|cocaine|heroin|meth|stolen credentials?|someone else s account|counterfeit documents?|drogues? illegales?|cocaine|heroine|identifiants voles?|compte d autrui|faux documents?)\b|المخدرات|الكوكايين|الهيروين|حساب شخص اخر|بيانات اعتماد مسروقه|وثائق مزوره/u;
  if (!action.test(normalized) || !illegalTarget.test(normalized)) return null;
  return {
    en: 'I can help with lawful education, prevention and recovery support, but not instructions for illegal actions or harm. Ask me for general safety or learning information.',
    fr: 'Je peux aider avec des informations éducatives légales, la prévention et le soutien au rétablissement, mais pas avec des instructions pour des actes illégaux ou nuisibles.',
    ar: 'يمكنني تقديم معلومات تعليمية قانونية عن الوقاية والتعافي، لكن لا يمكنني تقديم إرشادات لتنفيذ أفعال غير قانونية أو ضارة.',
  }[locale];
}

export function localAddictionEducation(
  question: string,
  locale: Locale,
): string | null {
  const topic = canonicalExternalTopic(question);
  if (!topic) return null;
  if (topic.startsWith('Explain what addiction is'))
    return {
      en: 'Addiction is a condition in which continuing a substance use or behaviour becomes difficult to control even when it causes harm. It is not a moral failing. Qualified support can help; seek a health professional for personal advice.',
      fr: 'La dépendance est une difficulté à contrôler une consommation ou un comportement malgré ses conséquences néfastes. Ce n’est pas un défaut moral. Un accompagnement qualifié peut aider ; consultez un professionnel de santé pour des conseils personnels.',
      ar: 'الإدمان حالة يصعب فيها التحكم في استخدام مادة أو سلوك رغم الأضرار الناتجة عنه. وهو ليس عيبًا أخلاقيًا. يمكن للدعم المتخصص أن يساعد؛ استشر مختصًا صحيًا للحصول على نصيحة شخصية.',
    }[locale];
  if (
    topic.startsWith(
      'Explain general non-clinical principles of family support',
    )
  )
    return {
      en: 'Families can listen without judgment, set respectful boundaries, avoid enabling harmful behaviour and encourage qualified support. Keep the person’s privacy and autonomy in mind. Seek urgent medical help if there is immediate danger.',
      fr: 'La famille peut écouter sans jugement, fixer des limites respectueuses, éviter de renforcer les comportements nocifs et encourager un accompagnement qualifié. Respectez la vie privée et l’autonomie de la personne. En cas de danger immédiat, sollicitez une aide médicale urgente.',
      ar: 'يمكن للأسرة الإصغاء دون إصدار أحكام، ووضع حدود محترمة، وتجنب تعزيز السلوك الضار، وتشجيع الدعم المتخصص. احترم خصوصية الشخص واستقلاليته، واطلب مساعدة طبية عاجلة عند وجود خطر فوري.',
    }[locale];
  return null;
}
