import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';
import { resolveTutorQuiz } from './assistant-tutor-quiz';
import { resolveStudyPlan } from './assistant-study-plan';

// Closed, non-clinical lessons written locally. No user-derived prompts,
// external facts, prices, personal assessment, or mutable progress records.
const lessons = [
  {
    aliases: [
      'Practice English present tenses',
      'Present simple vs present continuous',
      'Pratiquer les temps du présent en anglais',
      'Différence entre present simple et present continuous',
      'تدرب على أزمنة المضارع في الإنجليزية',
      'ما الفرق بين المضارع البسيط والمضارع المستمر',
    ],
    exercise: {
      en: 'General learning guidance: use the present simple for habits (“I go to class every Monday”) and the present continuous for actions happening now (“I am going to class now”). Try it: choose go or am going for each gap: 1) I ___ to class every Monday. 2) I ___ to class right now. Select Check answer when ready.',
      fr: 'Aide générale à l’apprentissage : le present simple indique une habitude (« I go to class every Monday ») ; le present continuous indique une action en cours (« I am going to class now »). Exercice : choisissez go ou am going. 1) I ___ to class every Monday. 2) I ___ to class right now. Sélectionnez Vérifier la réponse.',
      ar: 'إرشاد تعليمي عام: نستخدم المضارع البسيط للعادات (I go to class every Monday)، والمضارع المستمر لحدث يجري الآن (I am going to class now). تمرين: اختر go أو am going. 1) I ___ to class every Monday. 2) I ___ to class right now. اختر تحقق من الإجابة.',
    },
    answer: {
      en: 'Answer: 1) go — every Monday is a routine. 2) am going — right now signals an action in progress. Try one more sentence about your daily routine and another about what is happening now.',
      fr: 'Réponse : 1) go — every Monday indique une habitude. 2) am going — right now indique une action en cours. Essayez une phrase sur une habitude et une autre sur une action en cours.',
      ar: 'الإجابة: 1) go — كل يوم اثنين يدل على عادة. 2) am going — right now يدل على حدث يجري الآن. جرّب كتابة جملة عن عادة وأخرى عن حدث يحصل الآن.',
    },
  },
  {
    aliases: [
      'Explain the difference between passé composé and imparfait',
      'Practice French past tenses',
      'Explique la différence entre le passé composé et l’imparfait',
      'Pratiquer le passé composé et l’imparfait',
      'ما الفرق بين passé composé و imparfait',
      'تدرب على الماضي في الفرنسية',
    ],
    exercise: {
      en: 'General learning guidance: passé composé describes completed events; imparfait often describes background, habits or an ongoing situation. Example: Je suis arrivé(e) pendant qu’il pleuvait. Exercise: complete “Hier, quand je (arriver), il (pleuvoir).” Select Check answer.',
      fr: 'Aide générale à l’apprentissage : le passé composé présente un événement achevé ; l’imparfait décrit souvent le contexte, une habitude ou une situation en cours. Exemple : Je suis arrivé(e) pendant qu’il pleuvait. Exercice : « Hier, quand je (arriver), il (pleuvoir). » Sélectionnez Vérifier la réponse.',
      ar: 'إرشاد تعليمي عام: يصف passé composé حدثًا اكتمل، بينما يصف imparfait غالبًا الخلفية أو العادة أو موقفًا مستمرًا. مثال: Je suis arrivé(e) pendant qu’il pleuvait. تمرين: أكمل « Hier, quand je (arriver), il (pleuvoir). » اختر تحقق من الإجابة.',
    },
    answer: {
      en: 'Answer: Hier, quand je suis arrivé(e), il pleuvait. The arrival is a completed event, while the rain is the ongoing background. With être, the past participle agrees with the subject.',
      fr: 'Réponse : Hier, quand je suis arrivé(e), il pleuvait. L’arrivée est un événement achevé ; la pluie constitue le contexte en cours. Avec être, le participe passé s’accorde avec le sujet.',
      ar: 'الإجابة: Hier, quand je suis arrivé(e), il pleuvait. الوصول حدث مكتمل، والمطر خلفية مستمرة. مع être يتوافق اسم المفعول مع الفاعل.',
    },
  },
  {
    aliases: [
      'Create a 7-day study plan',
      'Give me a seven-day study plan',
      'Créer un plan de révision sur 7 jours',
      'Plan de révision sur sept jours',
      'أنشئ خطة مراجعة لمدة 7 أيام',
      'خطة مراجعة لمدة سبعة أيام',
    ],
    exercise: {
      en: 'General learning guidance: choose one learning goal and a manageable 20-minute session each day. Day 1: list key topics and try a short pretest. Days 2–3: learn and recall without notes. Day 4: practise the hardest points. Day 5: mix old and new questions. Day 6: explain the topic aloud. Day 7: take a short test and plan the next review. Self-check: on Day 7, is rereading alone or answering questions before looking at notes the better way to test what you remember?',
      fr: 'Aide générale à l’apprentissage : choisissez un objectif et une séance réalisable de 20 minutes par jour. Jour 1 : listez les sujets et faites un petit test initial. Jours 2–3 : apprenez et rappelez de mémoire. Jour 4 : travaillez les points difficiles. Jour 5 : alternez questions anciennes et nouvelles. Jour 6 : expliquez le sujet à voix haute. Jour 7 : faites un test et planifiez la prochaine révision. Question : pour vérifier vos acquis, vaut-il mieux relire seulement ou répondre avant de consulter les notes ?',
      ar: 'إرشاد تعليمي عام: اختر هدفًا واحدًا وجلسة ممكنة مدتها 20 دقيقة كل يوم. اليوم 1: حدد المواضيع وجرّب اختبارًا قبليًا. اليومان 2–3: تعلم واسترجع دون ملاحظات. اليوم 4: تدرب على النقاط الصعبة. اليوم 5: نوّع الأسئلة. اليوم 6: اشرح الموضوع بصوتك. اليوم 7: اختبر نفسك وخطط للمراجعة التالية. سؤال: للتحقق مما تتذكر، هل تكفي إعادة القراءة أم تجيب قبل النظر إلى الملاحظات؟',
    },
    answer: {
      en: 'Answer: answering first is retrieval practice. Check your answers afterwards, correct mistakes, and revisit difficult items later. The plan is flexible; shorten a session if needed and keep the learning goal manageable.',
      fr: 'Réponse : répondre d’abord est un exercice de rappel actif. Vérifiez ensuite vos réponses, corrigez les erreurs et révisez plus tard les éléments difficiles. Adaptez la durée des séances à vos possibilités.',
      ar: 'الإجابة: الإجابة قبل النظر إلى الملاحظات هي ممارسة الاسترجاع النشط. تحقق من الإجابات وصحح الأخطاء ثم راجع العناصر الصعبة لاحقًا. عدّل مدة الجلسة حسب قدرتك وحافظ على هدف يمكن تحقيقه.',
    },
  },
] as const satisfies readonly {
  aliases: readonly string[];
  exercise: Record<Locale, string>;
  answer: Record<Locale, string>;
}[];

const checkAliases = [
  'Check answer',
  'Show answer',
  'Vérifier la réponse',
  'Afficher la réponse',
  'تحقق من الإجابة',
  'أظهر الإجابة',
];
const findLesson = (question: string) =>
  lessons.find((lesson) =>
    lesson.aliases.some(
      (alias) => normaliseQuestion(alias) === normaliseQuestion(question),
    ),
  );
export function resolveTutorPractice(
  question: string,
  previousUserQuestion: string | undefined,
  locale: Locale,
) {
  const plan = resolveStudyPlan(question, previousUserQuestion, locale);
  if (plan) return plan;
  const quiz = resolveTutorQuiz(question, previousUserQuestion, locale);
  if (quiz) return quiz;
  const lesson = findLesson(question);
  if (lesson)
    return { id: 'learning-practice' as const, text: lesson.exercise[locale] };
  if (
    !checkAliases.some(
      (alias) => normaliseQuestion(alias) === normaliseQuestion(question),
    )
  )
    return null;
  const previous = previousUserQuestion
    ? findLesson(previousUserQuestion)
    : undefined;
  return {
    id: 'learning-practice-answer' as const,
    text:
      previous?.answer[locale] ??
      {
        en: 'Choose a practice question first, for example “Practice English present tenses”, “Practice French past tenses” or “Create a 7-day study plan”.',
        fr: 'Commencez par un exercice, par exemple « Pratiquer les temps du présent en anglais », « Pratiquer le passé composé et l’imparfait » ou « Créer un plan de révision sur 7 jours ».',
        ar: 'اختر تمرينًا أولًا، مثل « تدرب على أزمنة المضارع في الإنجليزية » أو « تدرب على الماضي في الفرنسية » أو « أنشئ خطة مراجعة لمدة 7 أيام ».',
      }[locale],
  };
}
