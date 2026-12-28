import type { Locale } from '@luminol/localization';

const copy = {
  en: {
    heading: 'Academy policies and privacy',
    privacy: 'Privacy policy',
    refunds: 'Bookings, cancellations and refunds',
    cookies: 'Cookie policy',
    terms: 'Terms of service',
    request: 'Request access to or deletion of your data',
    subject: 'Luminol portal data request',
    guardian:
      'A parent or legal guardian should contact the academy before opening an account for a child.',
  },
  fr: {
    heading: 'Politiques et confidentialité de l’académie',
    privacy: 'Politique de confidentialité',
    refunds: 'Réservations, annulations et remboursements',
    cookies: 'Politique de cookies',
    terms: 'Conditions d’utilisation',
    request: 'Demander l’accès aux données ou leur suppression',
    subject: 'Demande de données du portail Luminol',
    guardian:
      'Pour un enfant, le parent ou représentant légal doit contacter l’académie avant d’ouvrir un compte.',
  },
  ar: {
    heading: 'سياسات الأكاديمية والخصوصية',
    privacy: 'سياسة الخصوصية',
    refunds: 'الحجز والإلغاء والاسترداد',
    cookies: 'سياسة ملفات تعريف الارتباط',
    terms: 'شروط الاستخدام',
    request: 'طلب الوصول إلى بياناتك أو حذفها',
    subject: 'طلب بيانات من بوابة لومينول',
    guardian:
      'على الوالد أو الولي القانوني التواصل مع الأكاديمية قبل فتح حساب للطفل.',
  },
} as const;

/** Public academy policy routes; no policy text or new legal claims. */
export function getPortalPolicyNavigation(locale: Locale) {
  const text = copy[locale];
  return {
    ...text,
    links: [
      { path: '/privacy', label: text.privacy },
      { path: '/legal/terms', label: text.terms },
      { path: '/legal/refunds', label: text.refunds },
      { path: '/legal/cookies', label: text.cookies },
    ] as const,
    dataRequestHref: `mailto:luminolacademy09@gmail.com?subject=${encodeURIComponent(text.subject)}`,
  };
}
