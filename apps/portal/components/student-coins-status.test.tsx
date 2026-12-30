import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StudentCoinsStatus } from './student-coins-status';
import { StudentPointsBadge } from './student-points-badge';
const labels = [
  [
    'en',
    'Balance currently unavailable',
    'Balance under review',
    'Available balance',
  ],
  [
    'fr',
    'Solde actuellement indisponible',
    'Solde en cours de vérification',
    'Solde disponible',
  ],
  ['ar', 'الرصيد غير متاح حاليًا', 'الرصيد قيد المراجعة', 'الرصيد المتاح'],
] as const;
describe('coins honest status', () => {
  it.each(labels)(
    'unavailable, review, verified balance and stable link (%s)',
    (locale, unavailable, review, available) => {
      const html = renderToStaticMarkup(
        <StudentCoinsStatus locale={locale} points={null} />,
      );
      expect(html).toContain(unavailable);
      expect(html).not.toContain(available + ':');
      expect(html).toContain('id="points-title"');
      expect(html).toContain('/media/luminol-coin-v2.webp');
      expect(html).toContain('alt=""');
      const underReview = renderToStaticMarkup(
        <StudentCoinsStatus
          locale={locale}
          points={{ availablePoints: 123, reviewRequired: true }}
        />,
      );
      expect(underReview).toContain(review);
      expect(underReview).not.toContain('123');
      const confirmed = renderToStaticMarkup(
        <StudentCoinsStatus
          locale={locale}
          points={{ availablePoints: 0, reviewRequired: false }}
        />,
      );
      expect(confirmed).toContain(available);
      expect(confirmed).not.toContain(unavailable);
      const badge = renderToStaticMarkup(
        <StudentPointsBadge locale={locale} points={null} />,
      );
      expect(badge).toContain('/' + locale + '/account#points-title');
      expect(badge).toContain('/media/luminol-coin-v2.webp');
      expect(badge).toContain('alt=""');
      expect(badge).not.toContain('availablePoints');
    },
  );
});
