import type { Locale } from '@luminol/localization';

// An aborted response does not establish whether the server saved the draft.
export const PUBLIC_SUBMISSION_TIMEOUT_MS = 20_000;

export const publicSubmissionUnconfirmed: Record<Locale, string> = {
  en: 'We could not confirm receipt. Your details are still here. Please retry the same request.',
  fr: 'Nous n’avons pas pu confirmer la réception. Vos informations sont conservées dans le formulaire. Veuillez réessayer la même demande.',
  ar: 'تعذّر تأكيد الاستلام. لا تزال بياناتك في النموذج. يُرجى إعادة إرسال الطلب نفسه.',
};
