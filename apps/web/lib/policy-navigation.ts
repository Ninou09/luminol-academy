import { localizeHref, type Locale } from '@luminol/localization';

import { privacyPolicy } from './privacy-policy';
import { legalDocuments, publicLegal } from './public-legal';

export const policyUi = {
  en: {
    directory: 'Academy policies',
    preview: 'Policy preview',
    full: 'Read full policy',
    close: 'Close preview',
    contact: 'Contact the academy',
    reference: 'Legal reference',
  },
  fr: {
    directory: 'Politiques de l’académie',
    preview: 'Aperçu de la politique',
    full: 'Lire le texte intégral',
    close: 'Fermer l’aperçu',
    contact: 'Contacter l’académie',
    reference: 'Référence juridique',
  },
  ar: {
    directory: 'سياسات الأكاديمية',
    preview: 'لمحة عن السياسة',
    full: 'قراءة النص الكامل',
    close: 'إغلاق المعاينة',
    contact: 'التواصل مع الأكاديمية',
    reference: 'المرجع القانوني',
  },
} as const;

export function getPolicyLinks(locale: Locale) {
  const privacy = privacyPolicy[locale];
  return [
    {
      id: 'privacy',
      title: privacy.linkLabel,
      href: localizeHref(locale, '/privacy'),
      excerpt: privacy.heroBody,
    },
    ...legalDocuments.map((id) => {
      const policy = publicLegal[locale].documents[id];
      return {
        id,
        title: policy.title,
        href: localizeHref(locale, '/legal/' + id),
        excerpt: policy.paragraphs[0] ?? '',
      };
    }),
  ];
}
