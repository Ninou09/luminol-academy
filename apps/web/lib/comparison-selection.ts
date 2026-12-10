import { localizeHref, type Locale } from '@luminol/localization';

export const comparisonLimit = 3;

export function comparisonHref(locale: Locale, slugs: readonly string[]) {
  const params = new URLSearchParams();
  for (const slug of slugs.slice(0, comparisonLimit))
    params.append('programme', slug);
  const route = localizeHref(locale, '/programmes/compare');
  return params.size ? `${route}?${params}#comparison-results` : route;
}

export const shortlistCopy = {
  en: {
    title: 'Your comparison shortlist',
    jump: 'Open your shortlist',
    compare: 'Compare programmes',
    add: 'Add to shortlist',
    selected: 'In your shortlist',
    remove: 'Remove from shortlist',
    clear: 'Clear shortlist',
    limit: 'Remove a programme before adding another.',
    unavailable: 'Some saved programmes are currently unavailable.',
    removeUnavailable: 'Remove unavailable programmes',
  },
  fr: {
    title: 'Votre sélection à comparer',
    jump: 'Ouvrir votre sélection',
    compare: 'Comparer les formations',
    add: 'Ajouter à la sélection',
    selected: 'Dans votre sélection',
    remove: 'Retirer de la sélection',
    clear: 'Vider la sélection',
    limit: 'Retirez une formation avant d’en ajouter une autre.',
    unavailable:
      'Certaines formations enregistrées sont actuellement indisponibles.',
    removeUnavailable: 'Retirer les formations indisponibles',
  },
  ar: {
    title: 'قائمتك للمقارنة',
    jump: 'افتح قائمة المقارنة',
    compare: 'قارن البرامج',
    add: 'أضف إلى قائمة المقارنة',
    selected: 'في قائمة المقارنة',
    remove: 'أزل من قائمة المقارنة',
    clear: 'امسح قائمة المقارنة',
    limit: 'أزل برنامجًا قبل إضافة برنامج آخر.',
    unavailable: 'بعض البرامج في القائمة غير متاحة حاليًا.',
    removeUnavailable: 'أزل البرامج غير المتاحة',
  },
} as const;
