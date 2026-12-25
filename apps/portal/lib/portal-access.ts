import { parseLocale } from '@luminol/localization';

/** Never invite real customers to use an unverified development Clerk instance. */
export function isPortalAuthenticationReady() {
  return (
    process.env.LUMINOL_LEARNER_PORTAL_READY === '1' &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_live_') ===
      true
  );
}

export function portalLocaleFromPath(pathname: string) {
  return parseLocale(pathname.split('/')[1]);
}

export const portalRecoveryCopy = {
  en: {
    title: 'Your account is not ready yet',
    unavailable:
      'Public account access is still being verified. Please do not enter personal information or credentials in the test environment. Contact the academy instead.',
    syncTitle: 'We are preparing your account',
    syncBody:
      'Your sign-in is recognized, but the academy profile is not available yet. No learner information has been displayed. Try again shortly or contact the academy for help.',
    errorTitle: 'We could not load your account',
    errorBody:
      'Your information has not been displayed. Try again or contact the academy if the problem continues.',
    retry: 'Try again',
    account: 'Back to account information',
    contact: 'Contact the academy',
  },
  fr: {
    title: 'Votre compte n’est pas encore prêt',
    unavailable:
      'L’accès public aux comptes est en cours de vérification. Ne saisissez pas de données personnelles ni d’identifiants dans l’environnement de test. Contactez plutôt l’académie.',
    syncTitle: 'Nous préparons votre compte',
    syncBody:
      'Votre connexion est reconnue, mais votre profil académique n’est pas encore disponible. Aucune information d’apprenant n’a été affichée. Réessayez dans quelques instants ou contactez l’académie.',
    errorTitle: 'Impossible de charger votre compte',
    errorBody:
      'Vos informations n’ont pas été affichées. Réessayez ou contactez l’académie si le problème persiste.',
    retry: 'Réessayer',
    account: 'Retour aux informations du compte',
    contact: 'Contacter l’académie',
  },
  ar: {
    title: 'حسابك غير جاهز بعد',
    unavailable:
      'يجري التحقق من جاهزية الوصول العام إلى الحسابات. لا تُدخل بياناتك الشخصية أو معلومات الدخول في بيئة الاختبار. تواصل مع الأكاديمية بدلاً من ذلك.',
    syncTitle: 'نعمل على إعداد حسابك',
    syncBody:
      'تم التعرّف على تسجيل دخولك، لكن ملفك الأكاديمي غير متاح بعد. لم تُعرض أي معلومات عن المتعلّم. أعد المحاولة بعد قليل أو تواصل مع الأكاديمية للمساعدة.',
    errorTitle: 'تعذّر تحميل حسابك',
    errorBody:
      'لم تُعرض معلوماتك. أعد المحاولة أو تواصل مع الأكاديمية إذا استمرت المشكلة.',
    retry: 'إعادة المحاولة',
    account: 'العودة إلى معلومات الحساب',
    contact: 'تواصل مع الأكاديمية',
  },
} as const;
