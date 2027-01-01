import type { Locale } from '@luminol/localization';
import { quizChoiceLabels, quizTopics } from './assistant-quiz-copy';
import { normaliseQuestion } from './assistant-text';

type Choice = 'A' | 'B';
type Topic = keyof typeof quizTopics;

// Fictional, educational examples only. No clinical evaluation, personalized
// assessment, stored scores, academy-specific claims or external AI calls.
const quizzes = {
  research: {
    correct: 'A',
    exercise: {
      en: 'Research literacy practice. A fictional survey finds that students who reviewed more often also scored higher. Which conclusion is justified?\nA. The survey shows an association; it does not by itself prove causation.\nB. The survey proves that reviewing caused the higher scores.',
      fr: 'Exercice de lecture critique. Une enquête fictive constate que les étudiants qui révisent plus souvent obtiennent aussi de meilleurs résultats. Quelle conclusion est justifiée ?\nA. L’enquête montre une association, pas à elle seule une causalité.\nB. Elle prouve que les révisions ont causé les meilleurs résultats.',
      ar: 'تمرين في قراءة البحوث. وجدت دراسة استقصائية افتراضية أن الطلاب الذين يراجعون أكثر يحصلون أيضًا على نتائج أعلى. ما الاستنتاج المبرر؟\nأ. توجد علاقة ارتباط، ولا تثبت الدراسة وحدها السببية.\nب. تثبت الدراسة أن المراجعة سببت النتائج الأعلى.',
    },
    explanation: {
      en: 'Option A is justified. Other factors, such as prior knowledge or available study time, could influence both variables. A comparison that controls relevant factors would give stronger evidence of a causal effect.',
      fr: 'La réponse A est justifiée. D’autres facteurs, comme les connaissances antérieures ou le temps disponible, peuvent influencer les deux variables. Une comparaison qui contrôle les facteurs pertinents renforcerait les preuves d’un effet causal.',
      ar: 'الإجابة أ هي المبررة. قد تؤثر عوامل أخرى مثل المعرفة السابقة أو الوقت المتاح للدراسة في المتغيرين. وتوفر المقارنة التي تضبط العوامل ذات الصلة أدلة أقوى على الأثر السببي.',
    },
  },
  communication: {
    correct: 'B',
    exercise: {
      en: 'Professional communication practice. You need a colleague to share a fictional meeting agenda before a deadline. Which message is clearer?\nA. “Send me that soon.”\nB. “Could you share the draft agenda by Friday noon? Let me know if the timing is difficult.”',
      fr: 'Exercice de communication professionnelle. Vous avez besoin d’un ordre du jour fictif avant une échéance. Quel message est le plus clair ?\nA. « Envoie-moi ça bientôt. »\nB. « Pourrais-tu envoyer le projet d’ordre du jour d’ici vendredi midi ? Dis-moi si ce délai est difficile. »',
      ar: 'تمرين في التواصل المهني. تحتاج إلى مسودة جدول أعمال افتراضي قبل موعد محدد. أي رسالة أوضح؟\nأ. «أرسل لي ذلك قريبًا».\nب. «هل يمكنك إرسال مسودة جدول الأعمال بحلول ظهر الجمعة؟ أخبرني إن كان الموعد صعبًا».',
    },
    explanation: {
      en: 'Option B states the deliverable and deadline politely, while leaving room to negotiate timing. A useful request tells the other person what is needed, by when, and how to flag a difficulty.',
      fr: 'La réponse B précise le document et son délai avec courtoisie, tout en laissant la possibilité de discuter de l’échéance. Une demande utile indique ce qui est attendu, quand et comment signaler une difficulté.',
      ar: 'تحدد الإجابة ب المطلوب والموعد بأسلوب مهذب، مع إتاحة المجال لمناقشة الوقت. الطلب الواضح يبين ما هو المطلوب ومتى وكيف يمكن الإشارة إلى صعوبة.',
    },
  },
  observation: {
    correct: 'A',
    exercise: {
      en: 'Observation and inference practice. In a fictional discussion, a colleague paused for several seconds before answering. Which statement reports an observation rather than an interpretation?\nA. “They paused for several seconds before answering.”\nB. “They were angry about the question.”',
      fr: 'Exercice d’observation et d’interprétation. Dans une discussion fictive, une personne fait une pause de quelques secondes avant de répondre. Quelle phrase décrit une observation plutôt qu’une interprétation ?\nA. « Elle a marqué une pause de quelques secondes avant de répondre. »\nB. « Elle était en colère à cause de la question. »',
      ar: 'تمرين في الملاحظة والاستنتاج. في نقاش افتراضي، توقف زميل لثوانٍ قبل الإجابة. أي عبارة تصف ملاحظة بدلًا من تفسير؟\nأ. «توقف لثوانٍ قبل الإجابة».\nب. «كان غاضبًا من السؤال».',
    },
    explanation: {
      en: 'Option A describes something observable. Option B infers an internal emotional state that the pause alone does not establish. Distinguish the facts you observed from the interpretations you might explore respectfully.',
      fr: 'La réponse A décrit un fait observable. La réponse B suppose un état émotionnel que la pause seule ne permet pas d’établir. Distinguez les faits observés des interprétations que vous pourriez explorer avec respect.',
      ar: 'تصف الإجابة أ أمرًا يمكن ملاحظته. أما ب فتفترض حالة عاطفية داخلية لا يثبتها التوقف وحده. ميّز بين الوقائع التي لاحظتها والتفسيرات التي يمكنك استكشافها باحترام.',
    },
  },
} as const satisfies Record<
  Topic,
  {
    correct: Choice;
    exercise: Record<Locale, string>;
    explanation: Record<Locale, string>;
  }
>;

const feedback = {
  en: {
    correct: 'Correct. ',
    incorrect: 'Not quite. ',
    missing: 'Choose a quiz first, then select option A or B.',
  },
  fr: {
    correct: 'Bonne réponse. ',
    incorrect: 'Pas tout à fait. ',
    missing:
      'Choisissez d’abord un exercice, puis sélectionnez la réponse A ou B.',
  },
  ar: {
    correct: 'إجابة صحيحة. ',
    incorrect: 'ليست الإجابة الأدق. ',
    missing: 'اختر تمرينًا أولًا، ثم اختر الإجابة أ أو ب.',
  },
} as const;

const topics = Object.entries(quizTopics) as [Topic, Record<Locale, string>][];
const findQuiz = (query: string) => {
  const normalized = normaliseQuestion(query);
  const match = topics.find(([, titles]) =>
    Object.values(titles).some(
      (title) => normaliseQuestion(title) === normalized,
    ),
  );
  return match ? quizzes[match[0]] : undefined;
};

export function resolveTutorQuiz(
  question: string,
  previousUserQuestion: string | undefined,
  locale: Locale,
) {
  const quiz = findQuiz(question);
  if (quiz)
    return { id: 'learning-quiz' as const, text: quiz.exercise[locale] };

  const normalized = normaliseQuestion(question);
  const choice = (['A', 'B'] as const).find((option) =>
    Object.values(quizChoiceLabels).some(
      (labels) => normaliseQuestion(labels[option]) === normalized,
    ),
  );
  if (!choice) return null;
  const previous = previousUserQuestion
    ? findQuiz(previousUserQuestion)
    : undefined;
  const copy = feedback[locale];
  return {
    id: 'learning-quiz-feedback' as const,
    text: previous
      ? (choice === previous.correct ? copy.correct : copy.incorrect) +
        previous.explanation[locale]
      : copy.missing,
  };
}
