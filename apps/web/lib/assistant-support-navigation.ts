import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';

type SupportKind = 'account' | 'privacy' | 'certificate';

// Deliberately recognise complete, public support questions rather than
// collecting account or certificate identifiers, or interpreting mixed tasks.
const variants = {
  account: [
    'I forgot my password',
    'How do I reset my password',
    'How can I reset my password',
    'How do I log in to my student portal',
    'How do I sign in to my account',
    'How can I access my student account',
    'How do I access my student portal',
    'J’ai oublié mon mot de passe',
    'Comment réinitialiser mon mot de passe',
    'Comment accéder à mon espace étudiant',
    'Comment me connecter à mon compte',
    'Comment accéder à mon compte',
    'Je ne peux pas me connecter à mon espace étudiant',
    'نسيت كلمة المرور',
    'كيف أعيد تعيين كلمة المرور',
    'كيف أستعيد كلمة المرور',
    'كيف أدخل إلى حسابي',
    'كيف أسجل الدخول إلى حسابي',
    'كيف أدخل إلى فضاء الطالب',
    'لا أستطيع تسجيل الدخول إلى حسابي',
  ],
  privacy: [
    'I want to delete my personal data',
    'How can I delete my personal data',
    'How do I request deletion of my data',
    'How can I access my personal data',
    'How can I correct my personal data',
    'Where is your privacy policy',
    'What is your privacy policy',
    'Comment demander la suppression de mes données personnelles',
    'Je veux supprimer mes données personnelles',
    'Comment accéder à mes données personnelles',
    'Comment corriger mes données personnelles',
    'Où est votre politique de confidentialité',
    'Quelle est votre politique de confidentialité',
    'كيف أطلب حذف بياناتي الشخصية',
    'أريد حذف بياناتي الشخصية',
    'كيف أطلب الوصول إلى بياناتي الشخصية',
    'كيف أصحح بياناتي الشخصية',
    'أين سياسة الخصوصية',
    'ما هي سياسة الخصوصية',
  ],
  certificate: [
    'How can I verify my certificate',
    'How do I verify my certificate',
    'How do I check my attendance certificate',
    'How can I check my certificate',
    'How do I verify an attendance certificate',
    'Comment vérifier mon attestation',
    'Comment vérifier mon certificat',
    'Comment vérifier une attestation de participation',
    'Comment vérifier mon attestation de présence',
    'كيف أتحقق من شهادتي',
    'كيف أتحقق من شهادة الحضور',
    'كيف أتأكد من صحة شهادتي',
  ],
} as const satisfies Record<SupportKind, readonly string[]>;

const intents = new Map<string, SupportKind>(
  (Object.keys(variants) as SupportKind[]).flatMap((kind) =>
    variants[kind].map((phrase) => [normaliseQuestion(phrase), kind] as const),
  ),
);

const copy = {
  account: {
    en: 'Open My account in the academy website header. Use the official sign-in screen’s recovery option if available; otherwise contact the academy team. Never share a password or one-time sign-in code here. I cannot access or reset an account from this chat.',
    fr: 'Ouvrez Mon espace dans l’en-tête du site de l’académie. Utilisez l’option de récupération de l’écran de connexion officiel si elle est disponible ; sinon, contactez l’équipe. Ne partagez jamais de mot de passe ni de code de connexion ici. Je ne peux pas accéder à un compte ni le réinitialiser depuis ce chat.',
    ar: 'افتح حسابي من أعلى موقع الأكاديمية. استخدم خيار استعادة الدخول في شاشة تسجيل الدخول الرسمية إن توفر، وإلا فتواصل مع فريق الأكاديمية. لا تشارك كلمة المرور أو رمز تسجيل الدخول هنا. لا أستطيع الوصول إلى حساب أو إعادة تعيينه من هذه المحادثة.',
  },
  privacy: {
    en: 'Open the Privacy page to read the published policy and use the stated contact route for personal-data access, correction or deletion requests. The academy team handles those requests; I cannot access, correct or erase records from this chat. Do not share private identifiers here.',
    fr: 'Ouvrez la page Confidentialité pour lire la politique publiée et utiliser le contact indiqué pour les demandes d’accès, de rectification ou de suppression des données personnelles. L’équipe de l’académie traite ces demandes ; je ne peux pas consulter, corriger ni effacer vos dossiers depuis ce chat. Ne partagez pas d’identifiants privés ici.',
    ar: 'افتح صفحة الخصوصية للاطلاع على السياسة المنشورة واستخدم وسيلة التواصل المذكورة لطلبات الوصول إلى البيانات الشخصية أو تصحيحها أو حذفها. يتولى فريق الأكاديمية معالجة الطلبات؛ لا أستطيع الوصول إلى السجلات أو تصحيحها أو حذفها من المحادثة. لا تشارك معرّفاتك الخاصة هنا.',
  },
  certificate: {
    en: 'Use the verification link shown on your attendance certificate, not a certificate code in this chat. If you do not have the link or cannot verify it, contact the academy team. I cannot verify a personal certificate from this conversation.',
    fr: 'Utilisez le lien de vérification figurant sur votre attestation de participation, et non un code dans ce chat. Si vous n’avez pas le lien ou si la vérification échoue, contactez l’équipe de l’académie. Je ne peux pas vérifier votre attestation personnelle depuis cette conversation.',
    ar: 'استخدم رابط التحقق الموجود على شهادة الحضور، ولا تضع رمز الشهادة في المحادثة. إذا لم يكن لديك الرابط أو تعذر التحقق، فتواصل مع فريق الأكاديمية. لا أستطيع التحقق من شهادة شخصية من هذه المحادثة.',
  },
} as const satisfies Record<SupportKind, Record<Locale, string>>;

export function resolveSupportNavigation(question: string, locale: Locale) {
  const text = normaliseQuestion(question)
    .replace(/^(?:please|s il vous plait|من فضلك)\s+/u, '')
    .replace(/\s+(?:please|s il vous plait|من فضلك)$/u, '');
  const kind = intents.get(text);
  if (!kind) return null;
  return {
    id: 'support-navigation' as const,
    text: copy[kind][locale],
    pages: kind === 'privacy' ? ['/privacy', '/contact'] : ['/contact'],
  };
}
