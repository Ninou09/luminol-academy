import { localizeHref, type Locale } from '@luminol/localization';

const website = 'https://luminol-academy-web.vercel.app';

const copy = {
  en: {
    privacy: 'Privacy policy',
    terms: 'Terms of service',
    request: 'Request access to or deletion of your data',
    subject: 'Luminol portal data request',
    guardian:
      'A parent or legal guardian should contact the academy before opening an account for a child.',
  },
  fr: {
    privacy: 'Politique de confidentialité',
    terms: 'Conditions d’utilisation',
    request: 'Demander l’accès aux données ou leur suppression',
    subject: 'Demande de données du portail Luminol',
    guardian:
      'Pour un enfant, le parent ou représentant légal doit contacter l’académie avant d’ouvrir un compte.',
  },
  ar: {
    privacy: 'سياسة الخصوصية',
    terms: 'شروط الاستخدام',
    request: 'طلب الوصول إلى بياناتك أو حذفها',
    subject: 'طلب بيانات من بوابة لومينول',
    guardian:
      'على الوالد أو الولي القانوني التواصل مع الأكاديمية قبل فتح حساب للطفل.',
  },
} as const;

export function PortalPrivacyLinks({
  locale,
  signUp = false,
}: {
  locale: Locale;
  signUp?: boolean;
}) {
  const text = copy[locale];
  return (
    <div className="portal-privacy">
      {signUp && <p>{text.guardian}</p>}
      <a href={new URL(localizeHref(locale, '/privacy'), website).href}>
        {text.privacy}
      </a>
      {' · '}
      <a href={new URL(localizeHref(locale, '/legal/terms'), website).href}>
        {text.terms}
      </a>
      {' · '}
      <a
        href={`mailto:luminolacademy09@gmail.com?subject=${encodeURIComponent(text.subject)}`}
      >
        {text.request}
      </a>
    </div>
  );
}
