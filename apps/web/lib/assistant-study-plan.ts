import type { Locale } from '@luminol/localization';
import {
  studyPlanDurations,
  studyPlanTopic,
} from './assistant-study-plan-copy';
import { normaliseQuestion } from './assistant-text';

const prompts = {
  en: 'Let’s make a realistic study session. Choose how much time you have (10, 20 or 40 minutes). I’ll suggest a learning structure you can use for any subject. No personal details are needed.',
  fr: 'Préparons une séance réaliste. Choisissez le temps disponible (10, 20 ou 40 minutes). Je vous proposerai une structure de révision pour toute matière. Aucune donnée personnelle n’est nécessaire.',
  ar: 'لنخطط لجلسة واقعية. اختر الوقت المتاح (10 أو 20 أو 40 دقيقة). سأقترح خطوات مراجعة تصلح لأي مادة، دون الحاجة إلى بيانات شخصية.',
} as const satisfies Record<Locale, string>;

const plans = {
  10: {
    en: '10-minute session\n2 min — write one specific learning goal.\n5 min — answer two or three questions without notes.\n3 min — check your answers, correct one error, and note what to review next.',
    fr: 'Séance de 10 minutes\n2 min — écrivez un objectif précis.\n5 min — répondez à deux ou trois questions sans vos notes.\n3 min — vérifiez vos réponses, corrigez une erreur et notez le prochain point à revoir.',
    ar: 'جلسة لمدة 10 دقائق\nدقيقتان — اكتب هدفًا تعليميًا محددًا.\n5 دقائق — أجب عن سؤالين أو ثلاثة دون ملاحظات.\n3 دقائق — تحقق من إجاباتك وصحح خطأ واحدًا وحدد ما ستراجعه لاحقًا.',
  },
  20: {
    en: '20-minute session\n3 min — choose a topic and write one learning goal.\n10 min — review a small part, then explain it without notes.\n5 min — compare your explanation with your notes and correct errors.\n2 min — schedule a later review of the most difficult point.',
    fr: 'Séance de 20 minutes\n3 min — choisissez un sujet et un objectif.\n10 min — révisez une petite partie puis expliquez-la sans vos notes.\n5 min — comparez avec vos notes et corrigez les erreurs.\n2 min — planifiez une prochaine révision du point le plus difficile.',
    ar: 'جلسة لمدة 20 دقيقة\n3 دقائق — اختر موضوعًا وهدفًا واحدًا.\n10 دقائق — راجع جزءًا صغيرًا ثم اشرحه دون ملاحظات.\n5 دقائق — قارن شرحك بالملاحظات وصحح الأخطاء.\nدقيقتان — حدد مراجعة لاحقة للنقطة الأصعب.',
  },
  40: {
    en: '40-minute session\n5 min — set a goal and try a short pretest.\n15 min — study one manageable section.\n5 min — take a break.\n10 min — practise mixed recall without notes.\n5 min — check answers and plan the next review.',
    fr: 'Séance de 40 minutes\n5 min — fixez un objectif et faites un petit test initial.\n15 min — étudiez une section raisonnable.\n5 min — faites une pause.\n10 min — variez les questions de rappel sans vos notes.\n5 min — vérifiez les réponses et planifiez la prochaine révision.',
    ar: 'جلسة لمدة 40 دقيقة\n5 دقائق — حدد هدفًا وجرّب اختبارًا قصيرًا.\n15 دقيقة — ادرس جزءًا محددًا.\n5 دقائق — خذ استراحة.\n10 دقائق — تدرب على أسئلة متنوعة دون ملاحظات.\n5 دقائق — صحح الإجابات وحدد المراجعة التالية.',
  },
} as const satisfies Record<
  keyof typeof studyPlanDurations,
  Record<Locale, string>
>;

const missing = {
  en: 'Open the focused study planner first, then choose a session length.',
  fr: 'Ouvrez d’abord le planificateur de révision, puis choisissez la durée.',
  ar: 'افتح مخطط المراجعة أولًا، ثم اختر مدة الجلسة.',
} as const satisfies Record<Locale, string>;

const matches = (question: string, variants: Record<Locale, string>) =>
  Object.values(variants).some(
    (value) => normaliseQuestion(value) === normaliseQuestion(question),
  );

/** Fixed local guidance; duration is selected explicitly, not inferred from private data. */
export function resolveStudyPlan(
  question: string,
  previous: string | undefined,
  locale: Locale,
) {
  if (matches(question, studyPlanTopic))
    return { id: 'learning-plan' as const, text: prompts[locale] };
  const time = ([10, 20, 40] as const).find((minutes) =>
    matches(question, studyPlanDurations[minutes]),
  );
  if (!time) return null;
  return {
    id: 'learning-plan-result' as const,
    text:
      previous && matches(previous, studyPlanTopic)
        ? plans[time][locale]
        : missing[locale],
  };
}
