import type { Locale } from '@luminol/localization';
import { matchingReviewedProgrammes } from './assistant-skills';
import { normaliseQuestion } from './assistant-text';

const MAX_PROVIDER_DAILY_CALLS = 10_000;
const MAX_SYSTEM_PROMPT_BYTES = 64 * 1024;
const MAX_PROVIDER_INPUT_BYTES = 96 * 1024;

/** The public provider requires deliberate, bounded server configuration. */
export function assistantProviderDailyLimit(
  env: Readonly<Record<string, string | undefined>>,
): number | null {
  if (env.LUMINOL_ASSISTANT_PROVIDER_ENABLED !== '1') return null;
  const raw = env.LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT;
  if (!raw || !/^[1-9][0-9]{0,4}$/.test(raw)) return null;
  const limit = Number(raw);
  return limit <= MAX_PROVIDER_DAILY_CALLS ? limit : null;
}

/** Limit the CMS-derived prompt as well as the already bounded chat history. */
export function assistantProviderInputFitsBudget(
  prompt: string,
  messages: readonly { role: string; content: string }[],
): boolean {
  const promptBytes = Buffer.byteLength(prompt, 'utf8');
  return (
    promptBytes <= MAX_SYSTEM_PROMPT_BYTES &&
    promptBytes + Buffer.byteLength(JSON.stringify(messages), 'utf8') <=
      MAX_PROVIDER_INPUT_BYTES
  );
}

function academyContext(text: string): boolean {
  const question = normaliseQuestion(text);
  return (
    /\b(?:luminol|academy|academie|your|our|vos|votre|notre|blida|courses?|programmes?|programs?|formations?|cours|training|workshops?|ateliers?|consultations?|enrolment|enrollment|registration|inscriptions?)\b|لومينول|الاكاديميه|عندكم|لديكم|الدوره|دوره|دورات|التكوين|تكوين|برنامج|استشاره|استشارات|التسجيل/u.test(
      question,
    ) || matchingReviewedProgrammes(text).length > 0
  );
}

/** Deliberately do not use bare "how much", "combien", "كم", or "شحال"
 * as fee tokens: visitors also ask about dates, hours and course duration.
 */
export function isAcademyPriceQuestion(
  question: string,
  previousQuestion?: string,
): boolean {
  const text = normaliseQuestion(question);
  const explicitFee =
    /\b(?:prices?|pricing|rates?|fees?|tuition|tarifs?|prix|frais|costs?|couts?|coute|coutent|payer|paiement|pay|payment)\b|(?:^|\s)(?:ال)?(?:سعر|اسعار|رسوم|تكلفه|ثمن|الدفع|دفع|سومه)(?:\s|$)/u.test(
      text,
    );
  const direct =
    /^(?:(?:what (?:is|are) (?:the )?(?:price|prices|fee|fees|cost|costs)|how much (?:does it cost|to pay|do i pay)|combien (?:ca coute|coute t il|coute t elle|a payer)|quel(?:s|le|les)? (?:est|sont) (?:le |les )?(?:prix|tarifs?))|(?:كم (?:السعر|الثمن|الرسوم|التكلفه)|ما (?:هو )?(?:السعر|الثمن|الرسوم|التكلفه)|شحال (?:السعر|الثمن|السومه)))(?:\s+please|\s+s il vous plait)?$/u.test(
      text,
    );
  if (
    direct ||
    /^(?:prices?|fees?|tuition|tarifs?|prix|frais|السعر|سعر|اسعار|رسوم|الرسوم|الثمن|تكلفه)$/u.test(
      text,
    ) ||
    /^(?:do you (?:have|publish|show|list) (?:prices?|fees?)|price list)$/u.test(
      text,
    )
  )
    return true;
  const hasContext =
    academyContext(question) ||
    (previousQuestion !== undefined &&
      matchingReviewedProgrammes(previousQuestion).length === 1);
  if (!hasContext) return false;
  return (
    explicitFee ||
    /\b(?:how much (?:is|are|for)|combien (?:pour|coute|coutent)|is (?:it|the .+) (?:free|paid)|est ce (?:gratuit|payant)|formation (?:gratuite|payante))\b|هل (?:الدوره|التكوين|البرنامج|الاستشاره) (?:مجانيه?|مدفوعه?)|(?:كم|شحال) (?:ثمن|سعر|تكلفه|سومه)/u.test(
      text,
    )
  );
}

export const assistantPriceReply: Record<Locale, string> = {
  en: 'Luminol does not publish fee amounts on this website. Please ask reception to confirm the terms for your chosen programme or service directly, without commitment.',
  fr: 'Luminol ne publie pas les montants des tarifs sur ce site. Demandez à l’accueil de vous confirmer directement, sans engagement, les conditions de la formation ou du service choisi.',
  ar: 'لا تنشر لومينول مبالغ الرسوم على هذا الموقع. يُرجى التواصل مع الاستقبال لتأكيد شروط البرنامج أو الخدمة التي اخترتها مباشرةً، من دون أي التزام.',
};

/** Additional conservative output guard. It does not reject plain numbers,
 * dates, duration or phone numbers, and is not an exhaustive price detector.
 */
export function hasProviderMonetaryAmount(reply: string): boolean {
  const folded = reply
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[٠-٩۰-۹]/g, (digit) =>
      String(digit.charCodeAt(0) - (digit >= '۰' ? 0x06f0 : 0x0660)),
    );
  const amount = String.raw`\d(?:[\d\s.,\u066b\u066c]*\d)?`;
  const currency = String.raw`(?:dzd|d\s*\.?\s*a\.?|usd|eur|gbp|euros?|dollars?|algerian dinars?|dinars?|د\s*\.?\s*ج|دينار(?:ا|ات)?(?:\s+جزائري(?:ا)?)?|[$€£])`;
  return (
    new RegExp(
      String.raw`(?<![\p{L}\p{N}])${amount}\s*${currency}(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])${currency}\s*${amount}(?![\p{L}\p{N}])`,
      'u',
    ).test(folded) ||
    /(?:\b(?:price|cost|fee|tuition|tarifs?|prix|frais)|(?:السعر|الثمن|الرسوم|التكلفة|التكلفه))\s*(?:[:=]|\bis\b|\best\b|\bsont\b|هو|هي)\s*\d/u.test(
      folded,
    )
  );
}
