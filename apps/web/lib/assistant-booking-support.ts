import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';

type Kind = 'change-booking' | 'refund' | 'withdraw-enquiry';
// Exact, public support intents only: a generic "cancel" could mean closing
// the chat, and a mixed request could include account or clinical information.
const variants = {
  'change-booking': [
    'How can I cancel my appointment',
    'How do I cancel my booking',
    'How can I cancel my booking',
    'Cancel my booking',
    'Cancel my appointment',
    'Can I cancel my appointment',
    'I need to cancel my appointment',
    'I want to cancel my consultation',
    'Can I reschedule my booking',
    'Can I change my appointment',
    'I want to cancel my appointment',
    'I want to cancel my reservation',
    'How do I cancel my registration',
    'How can I reschedule my appointment',
    'How do I reschedule my booking',
    'I want to reschedule my appointment',
    'Where are the cancellation terms',
    'Comment annuler mon rendez-vous',
    'Comment annuler ma réservation',
    'Je souhaite annuler mon rendez-vous',
    'Je veux annuler ma réservation',
    'Annulez mon rendez-vous',
    'Puis-je annuler mon rendez-vous',
    'Je veux reporter mon rendez-vous',
    'Comment changer mon rendez-vous',
    'Comment annuler mon inscription',
    'Comment reporter mon rendez-vous',
    'Je souhaite reporter mon rendez-vous',
    'Comment modifier ma réservation',
    'Où sont les conditions d’annulation',
    'كيف ألغي حجزي',
    'كيف ألغي موعدي',
    'أريد إلغاء حجزي',
    'أريد إلغاء موعدي',
    'كيف ألغي تسجيلي',
    'كيف أؤجل موعدي',
    'أريد تأجيل موعدي',
    'كيف أغير موعد الحجز',
    'كيف نلغي الحجز',
    'نحب نلغي الحجز',
    'هل يمكنني إلغاء الحجز',
    'كيف نبدل الموعد',
    'ألغ موعدي',
    'نحب نبدل موعد الاستشارة',
    'أين شروط الإلغاء',
  ],
  refund: [
    'How do I request a refund',
    'How can I request a refund',
    'I want a refund',
    'Can I get a refund',
    'Where is your refund policy',
    'What is your refund policy',
    'How can I get my money back',
    'Comment demander un remboursement',
    'Je souhaite demander un remboursement',
    'Je veux demander un remboursement',
    'Puis-je obtenir un remboursement',
    'Quelle est votre politique de remboursement',
    'Où est votre politique de remboursement',
    'Comment obtenir un remboursement',
    'كيف أطلب استرداد المبلغ',
    'كيف أطلب استرجاع المال',
    'أريد استرداد المبلغ',
    'هل يمكنني استرداد المبلغ',
    'أين سياسة الاسترداد',
    'ما هي سياسة الاسترداد',
    'كيف نسترجع دراهمي',
  ],
  'withdraw-enquiry': [
    'I sent an enquiry but changed my mind',
    'I want to withdraw my enquiry',
    'How can I withdraw my enquiry',
    'I sent an inquiry but changed my mind',
    'I want to withdraw my inquiry',
    'Je souhaite retirer ma demande de renseignements',
    'Je veux retirer ma demande de renseignements',
    'J’ai envoyé une demande mais j’ai changé d’avis',
    'Comment retirer ma demande de renseignements',
    'أريد سحب طلب الاستعلام',
    'كيف أسحب طلب الاستعلام',
    'أرسلت طلب استعلام وغيرت رأيي',
    'أريد التراجع عن طلب الاستعلام',
  ],
} as const satisfies Record<Kind, readonly string[]>;
const intents = new Map<string, Kind>(
  (Object.keys(variants) as Kind[]).flatMap((kind) =>
    variants[kind].map((phrase) => [normaliseQuestion(phrase), kind] as const),
  ),
);
// Source: the academy's public /legal/refunds and /legal/terms pages. The chat
// cannot inspect an individual's booking, payment, eligibility or rights.
const copy = {
  'change-booking': {
    en: 'Open Bookings, cancellations and refunds. To request a cancellation or rescheduling, contact the academy through its official contact route and provide your booking reference there if you have one. I cannot cancel or reschedule a booking in this chat; the team must review the applicable conditions. Do not share private booking identifiers or bank details here.',
    fr: 'Ouvrez Réservations, annulations et remboursements. Pour demander une annulation ou un report, contactez l’académie par son moyen de contact officiel et indiquez-lui votre référence de réservation si vous en avez une. Je ne peux pas annuler ni reporter une réservation depuis ce chat ; l’équipe examine les conditions applicables. Ne partagez pas d’identifiants privés ni de coordonnées bancaires ici.',
    ar: 'افتح صفحة الحجز والإلغاء والاسترداد. لطلب الإلغاء أو التأجيل، تواصل مع الأكاديمية عبر وسيلة التواصل الرسمية واذكر لها مرجع الحجز إن وُجد. لا أستطيع إلغاء حجز أو تأجيله من هذه المحادثة؛ يراجع الفريق الشروط المطبقة. لا تشارك معرّفات خاصة أو بيانات بنكية هنا.',
  },
  refund: {
    en: 'Open Bookings, cancellations and refunds and contact the academy through its official contact route. The team reviews the written booking conditions and any applicable rights. I cannot determine your refund eligibility, check a payment or issue a refund in this chat. Do not share bank or card details here.',
    fr: 'Ouvrez Réservations, annulations et remboursements et contactez l’académie par son moyen de contact officiel. L’équipe examine les conditions écrites de réservation et les droits éventuellement applicables. Je ne peux ni déterminer votre droit à un remboursement, ni vérifier un paiement, ni effectuer un remboursement depuis ce chat. Ne partagez pas de coordonnées bancaires ni de carte ici.',
    ar: 'افتح صفحة الحجز والإلغاء والاسترداد وتواصل مع الأكاديمية عبر وسيلة التواصل الرسمية. يراجع الفريق الشروط المكتوبة للحجز والحقوق المطبقة إن وجدت. لا أستطيع تحديد استحقاقك للاسترداد أو التحقق من دفعة أو رد المبلغ من هذه المحادثة. لا تشارك بيانات بنكية أو بيانات البطاقة هنا.',
  },
  'withdraw-enquiry': {
    en: 'Requests sent through the public academy site are enquiries only, without commitment or payment. If you want to withdraw an enquiry, contact the academy through its official contact route and explain your request. I cannot change or withdraw a submitted enquiry from this chat. No cancellation or refund is confirmed by this answer.',
    fr: 'Les demandes transmises sur le site public de l’académie sont des demandes de renseignements, sans engagement ni paiement. Pour retirer une demande, contactez l’académie par son moyen de contact officiel et expliquez votre souhait. Je ne peux pas modifier ni retirer une demande envoyée depuis ce chat. Cette réponse ne confirme aucune annulation ni aucun remboursement.',
    ar: 'الطلبات المرسلة عبر موقع الأكاديمية العام هي طلبات استعلام فقط، دون التزام أو دفع. إذا أردت سحب طلب استعلام فتواصل مع الأكاديمية عبر وسيلة التواصل الرسمية ووضح طلبك. لا أستطيع تعديل طلب مرسل أو سحبه من هذه المحادثة. هذا الرد لا يؤكد أي إلغاء أو استرداد.',
  },
} as const satisfies Record<Kind, Record<Locale, string>>;
export function resolveBookingSupport(question: string, locale: Locale) {
  const normalized = normaliseQuestion(question)
    .replace(/^(?:please|s il vous plait|من فضلك)\s+/u, '')
    .replace(/\s+(?:please|s il vous plait|من فضلك)$/u, '');
  const kind = intents.get(normalized);
  return kind
    ? {
        id: 'booking-support' as const,
        text: copy[kind][locale],
        pages: ['/legal/refunds', '/contact'],
      }
    : null;
}
