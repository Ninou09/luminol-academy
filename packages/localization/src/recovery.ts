import type { Locale } from './index';

const recoveryCopy = {
  en: {
    errorTitle: 'This page could not load',
    errorBody:
      'Try again, or return to your dashboard. If you were saving information, check its status before submitting it again.',
    retry: 'Try again',
    notFoundTitle: 'Page not found',
    notFoundBody: 'This page may have moved or the address may be incorrect.',
    dashboard: 'Return to dashboard',
  },
  fr: {
    errorTitle: 'Impossible de charger cette page',
    errorBody:
      'Réessayez ou revenez à votre tableau de bord. Si vous enregistriez des informations, vérifiez leur état avant de les renvoyer.',
    retry: 'Réessayer',
    notFoundTitle: 'Page introuvable',
    notFoundBody:
      'Cette page a peut-être été déplacée ou son adresse est incorrecte.',
    dashboard: 'Retour au tableau de bord',
  },
  ar: {
    errorTitle: 'تعذّر تحميل هذه الصفحة',
    errorBody:
      'أعد المحاولة أو عُد إلى لوحة التحكم. إذا كنت تحفظ معلومات، فتحقق من حالتها قبل إرسالها مجدداً.',
    retry: 'إعادة المحاولة',
    notFoundTitle: 'الصفحة غير موجودة',
    notFoundBody: 'ربما نُقلت هذه الصفحة أو أن عنوانها غير صحيح.',
    dashboard: 'العودة إلى لوحة التحكم',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function getRecoveryCopy(locale: Locale) {
  return recoveryCopy[locale];
}
