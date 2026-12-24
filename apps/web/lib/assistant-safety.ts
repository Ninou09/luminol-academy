import type { Locale } from '@luminol/localization';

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

/** Stop obvious credential/payment/identity disclosures before provider use. */
export function looksLikeSensitiveDisclosure(text: string): boolean {
  return /\b(?:my\s+(?:password|passport number|credit card number|social security number)|mon\s+(?:mot de passe|numéro de passeport|numéro de carte bancaire)|ma\s+(?:carte bancaire))\s*(?:is|est|[:=])\s*\S|(?:كلمه المرور|كلمة المرور|رقم بطاقتي البنكيه|رقم بطاقتي البنكية|رقم جواز سفري)\s*(?:هو|هي|[:=])\s*\S/iu.test(
    text,
  );
}

export const disclosureReply: Record<Locale, string> = {
  en: 'Please don’t share passwords, payment or sensitive identity details in this chat. For an academy enquiry, use the contact page or speak to reception.',
  fr: 'Ne partagez pas de mots de passe, de données de paiement ou d’identité sensibles ici. Pour une demande à l’académie, utilisez la page Contact ou parlez à l’accueil.',
  ar: 'يُرجى عدم مشاركة كلمات المرور أو بيانات الدفع أو الهوية الحساسة هنا. للاستفسار عن الأكاديمية، استخدم صفحة التواصل أو تحدّث إلى الاستقبال.',
};
