import type { Locale } from '@luminol/localization';

const copy = {
  en: {
    issued: 'Issued',
    due: 'Due',
    recorded: 'Recorded',
    receipt: 'Receipt',
    pendingReceipt: 'Receipt pending',
    noReceipt: 'No receipt issued',
    periodEnd: 'Current period ends',
    ending: 'Scheduled to end',
    periodEnded: 'Period ended',
    recordedEnd: 'Recorded period end',
    renewalUnconfirmed: 'Renewal not confirmed',
    noSubscriptions: 'No subscriptions recorded.',
    help: 'Questions about a payment?',
    contact: 'Contact the academy',
    note: 'This page shows recorded billing information. Access to paid courses is confirmed separately by the academy.',
  },
  fr: {
    issued: 'Émise le',
    due: 'Échéance',
    recorded: 'Enregistré le',
    receipt: 'Reçu',
    pendingReceipt: 'Reçu en attente',
    noReceipt: 'Aucun reçu émis',
    periodEnd: 'Fin de la période en cours',
    ending: 'Fin programmée',
    periodEnded: 'Période terminée',
    recordedEnd: 'Fin de période enregistrée',
    renewalUnconfirmed: 'Renouvellement non confirmé',
    noSubscriptions: 'Aucun abonnement enregistré.',
    help: 'Une question sur un paiement ?',
    contact: 'Contacter l’académie',
    note: 'Cette page affiche les informations de facturation enregistrées. L’accès aux cours payants est confirmé séparément par l’académie.',
  },
  ar: {
    issued: 'تاريخ الإصدار',
    due: 'تاريخ الاستحقاق',
    recorded: 'تاريخ التسجيل',
    receipt: 'إيصال',
    pendingReceipt: 'الإيصال قيد الإصدار',
    noReceipt: 'لم يصدر إيصال',
    periodEnd: 'نهاية الفترة الحالية',
    ending: 'انتهاء مجدول',
    periodEnded: 'انتهت الفترة',
    recordedEnd: 'نهاية الفترة المسجلة',
    renewalUnconfirmed: 'التجديد غير مؤكد',
    noSubscriptions: 'لا توجد اشتراكات مسجلة.',
    help: 'هل لديك سؤال بشأن دفعة؟',
    contact: 'تواصل مع الأكاديمية',
    note: 'تعرض هذه الصفحة معلومات الفوترة المسجلة. تؤكد الأكاديمية الوصول إلى الدورات المدفوعة بشكل منفصل.',
  },
} as const;

export const getFinanceDisplayCopy = (locale: Locale) => copy[locale];

export function getSubscriptionPeriodKey(
  subscription: {
    status: string;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd: boolean;
  },
  now: Date,
):
  | 'ending'
  | 'periodEnded'
  | 'renewalUnconfirmed'
  | 'periodEnd'
  | 'recordedEnd' {
  if (subscription.currentPeriodEnd <= now) return 'periodEnded';
  if (['CANCELLED', 'EXPIRED'].includes(subscription.status))
    return 'recordedEnd';
  if (subscription.cancelAtPeriodEnd) return 'ending';
  if (!['ACTIVE', 'TRIALING'].includes(subscription.status)) {
    return 'renewalUnconfirmed';
  }
  return 'periodEnd';
}

export function getPaymentReceiptState(
  paymentStatus: string,
  hasReceipt: boolean,
): 'receipt' | 'pendingReceipt' | 'noReceipt' {
  if (hasReceipt) return 'receipt';
  return ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(paymentStatus)
    ? 'pendingReceipt'
    : 'noReceipt';
}
