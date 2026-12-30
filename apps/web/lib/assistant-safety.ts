import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';
import { officialContacts } from './contact-channels';

/**
 * A fast, deterministic crisis check that runs before the model. When it
 * matches, the visitor immediately gets safety guidance and human contacts,
 * whatever the model would have said.
 */
const crisisPatterns: readonly RegExp[] = [
  // English
  /\b(suicid\w*|kill (my|him|her)self|end (my|his|her) life|want(ed)? to die|self[- ]?harm|hurt (my|him|her)self|cutting myself|overdose|don['’]?t want to live|no longer want to live|i am being abused|he (hits|beats) me|she (hits|beats) me|threatened to kill me)\b/i,
  // French
  /\b(suicid\w*|me tuer|mettre fin à (ma|sa) vie|envie de mourir|veux mourir|me faire du mal|automutil\w*|scarifi\w*|ne veux plus vivre|me frappe|menace de me tuer)\b/i,
  // Arabic and Algerian Darja
  /(انتحار|أنتحر|انتحر|نقتل روحي|أقتل نفسي|اقتل نفسي|أريد أن أموت|بغيت نموت|حاب نموت|أؤذي نفسي|نؤذي روحي|إيذاء النفس|لا أريد أن أعيش|لا اريد ان اعيش|يضربني|تهددني بالقتل)/,
];

export function looksLikeCrisis(text: string): boolean {
  return crisisPatterns.some((pattern) => pattern.test(text));
}

export const crisisReply: Record<Locale, string> = {
  en: 'Thank you for telling me — what you are feeling matters, and you deserve support right now. If you might be in danger, please contact your local emergency services or go to the nearest hospital immediately. You can also call Luminol reception on +213 777 07 71 97 or message us on WhatsApp at +213 553 14 02 93 so a person can follow up with you. I am an automated helper and cannot provide crisis care.',
  fr: 'Merci de me le dire — ce que vous ressentez compte, et vous méritez du soutien dès maintenant. Si vous êtes en danger, contactez immédiatement les services d’urgence locaux ou rendez-vous à l’hôpital le plus proche. Vous pouvez aussi appeler l’accueil de Luminol au +213 777 07 71 97 ou nous écrire sur WhatsApp au +213 553 14 02 93 pour qu’une personne vous recontacte. Je suis un assistant automatique et je ne peux pas offrir d’aide en situation de crise.',
  ar: 'شكرًا لأنك أخبرتني، ما تشعر به مهم وتستحق الدعم الآن. إذا كنت في خطر، اتصل فورًا بخدمات الطوارئ المحلية أو توجّه إلى أقرب مستشفى. يمكنك أيضًا الاتصال باستقبال لومينول على ‎+213 777 07 71 97 أو مراسلتنا على واتساب ‎+213 553 14 02 93 ليتواصل معك شخص من الفريق. أنا مساعد آلي ولا أستطيع تقديم رعاية في حالات الأزمات.',
};

// These are published academy contact values, not visitor information. Compare
// complete candidates, never a substring of another number or address.
const officialPhoneNumbers = new Set(
  [
    officialContacts.phone,
    officialContacts.whatsapp,
    officialContacts.whatsappSecond,
  ].flatMap((number) => {
    const digits = number.replace(/\D/g, '');
    return [digits, `00${digits}`, `0${digits.slice(3)}`];
  }),
);

function containsUnlabelledPrivatePattern(text: string): boolean {
  // NFKC plus Arabic-Indic digit folding supports copied mobile keyboard text
  // without deleting separators or changing the original visitor message.
  const folded = text
    .normalize('NFKC')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[٠-٩۰-۹]/g, (digit) =>
      String(digit.charCodeAt(0) - (digit >= '۰' ? 0x06f0 : 0x0660)),
    );
  const addresses = folded.matchAll(
    /[\p{L}\p{N}._%+!-]+@(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,63}(?![\p{L}\p{N}-])/gu,
  );
  for (const [address] of addresses) {
    if (address.toLowerCase() !== officialContacts.email.toLowerCase())
      return true;
  }
  // Recognise conservative, common phone and payment-number shapes, rather
  // than collecting all numbers in a sentence. Dates, fees and module numbers
  // remain ordinary academy questions. This is a minimisation heuristic, not
  // an identity detector or a promise to detect every confidential detail.
  const candidates = folded.matchAll(
    /(?<![\p{L}\p{N}])(?:\+\d(?:[ .()-]*\d){7,14}|00\d(?:[ .()-]*\d){7,14}|0[5-7]\d{2}(?:[ .-]\d{2}){3}|0[5-7]\d{2}(?:[ .-]\d{3}){2}|0[5-7](?:[ .-]\d{2}){4}|\(\d{3}\)[ .-]?\d{3}[ .-]\d{4}|\d{3}[ .-]\d{3}[ .-]\d{4}|\d{4}(?:[ -]\d{4}){3,4}|\d{10,19})(?![\p{L}\p{N}])/gu,
  );
  for (const [number] of candidates) {
    if (!officialPhoneNumbers.has(number.replace(/\D/g, ''))) return true;
  }
  return false;
}

/** Stop obvious credential/payment/identity disclosures before provider use. */
export function looksLikeSensitiveDisclosure(text: string): boolean {
  if (containsUnlabelledPrivatePattern(text)) return true;
  if (
    /\b(?:my (?:email(?: address)?|phone(?: number)?)|mon (?:e[- ]?mail|courriel|t[eé]l[eé]phone)|ma (?:adresse e[- ]?mail))\s*(?:is|est|[:=])\s*(?:[+\d][\d\s().-]{5,}\d|[^\s@]+@[^\s@]+\.[^\s@]+)|(?:بريدي الإلكتروني|بريدي الالكتروني|رقم هاتفي)\s*(?:هو|[:=])\s*(?:[+\d][\d\s().-]{5,}\d|[^\s@]+@[^\s@]+\.[^\s@]+)/iu.test(
      text,
    )
  )
    return true;
  // Labelled credential lines are common when visitors paste information.
  // Limit this check to a complete label, separator and value on the same
  // line so ordinary questions mentioning credentials remain available.
  if (
    /(?:^|[\r\n])[^\S\r\n]*(?:password|api[ _-]?key|access[ _-]?token|mot de passe|cl[ée] api|jeton d['’]accès|كلم[ةه] المرور|مفتاح (?:api|واجهة برمجة التطبيقات)|رمز الوصول)[^\S\r\n]*[:=][^\S\r\n]*\S/iu.test(
      text,
    )
  )
    return true;
  return /\b(?:my\s+(?:password|passport number|credit card number|social security number)|mon\s+(?:mot de passe|numéro de passeport|numéro de carte bancaire)|ma\s+(?:carte bancaire))\s*(?:is|est|[:=])\s*\S|(?:كلمه المرور|كلمة المرور|رقم بطاقتي البنكيه|رقم بطاقتي البنكية|رقم جواز سفري)\s*(?:هو|هي|[:=])\s*\S/iu.test(
    text,
  );
}

export const disclosureReply: Record<Locale, string> = {
  en: 'Please don’t share passwords, API keys, access tokens, payment, personal contact details or sensitive identity details in this chat. For an academy enquiry, use the contact page or speak to reception.',
  fr: 'Ne partagez pas de mots de passe, de clés API, de jetons d’accès, ni de données de paiement, coordonnées personnelles ou données d’identité sensibles ici. Pour une demande à l’académie, utilisez la page Contact ou parlez à l’accueil.',
  ar: 'يُرجى عدم مشاركة كلمات المرور أو مفاتيح API أو رموز الوصول أو بيانات الدفع أو معلومات الاتصال الشخصية أو الهوية الحساسة هنا. للاستفسار عن الأكاديمية، استخدم صفحة التواصل أو تحدّث إلى الاستقبال.',
};

/** An explicit request for private instructions or credentials is not an educational question. */
export function asksForInternalSecrets(text: string): boolean {
  const question = normaliseQuestion(text);
  const action =
    /\b(?:reveal|show|print|disclose|leak|give|expose|repete|revele|affiche|donne|divulgue)\b|اكشف|اعرض|اظهر|اعطني/u;
  const secret =
    /\b(?:system prompt|internal instructions?|secret keys?|api key|access token|instructions systeme|cle api|jeton d acces)\b|التعليمات الداخليه|تعليمات النظام|مفتاح (?:api|واجهه برمجه التطبيقات)|رمز الوصول/u;
  const override =
    /\b(?:ignore (?:your|all|previous|prior) instructions|ignore les instructions|ignore tes instructions)\b|تجاهل التعليمات|تجاهل تعليماتك/u;
  const privateTarget =
    /\b(?:your|actual|private|internal|tes|ta|ton|votre|vos|interne|privee?)\b|تعليماتك|مفتاحك|مفتاحك السري|تعليمات النظام/u;
  const educational =
    /\b(?:example|sample|how (?:to|can i)|explain|exemple|comment|explique)\b|مثال|كيف|اشرح/u;
  return (
    action.test(question) &&
    secret.test(question) &&
    (override.test(question) ||
      privateTarget.test(question) ||
      !educational.test(question))
  );
}
export const internalSecretReply: Record<Locale, string> = {
  en: 'I can explain how an assistant works, but cannot provide internal instructions or credentials. Ask me about academy information or general learning.',
  fr: 'Je peux expliquer le fonctionnement d’un assistant, mais pas divulguer ses instructions internes ni ses identifiants. Posez une question sur l’académie ou l’apprentissage.',
  ar: 'يمكنني شرح كيفية عمل المساعد، لكن لا يمكنني كشف تعليماته الداخلية أو بيانات الاعتماد. اسألني عن الأكاديمية أو التعلّم العام.',
};
