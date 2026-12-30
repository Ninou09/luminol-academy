import { formatLocalizedNumber, type Locale } from '@luminol/localization';
import type { LuminolPointsBalance } from '@luminol/database';
import { StudentCoinIcon } from './student-coin-icon';
const copy = {
  en: {
    title: 'Luminol Coins',
    unavailable: 'Balance currently unavailable',
    review: 'Balance under review',
    available: 'Available balance',
    unavailableBody:
      'No verified balance can be displayed yet. Rewards and conditions will be confirmed by the academy.',
    history: 'Activity history',
    historyBody: 'Activity history is not available here yet.',
    nonCash: 'Coins are internal rewards, not money.',
  },
  fr: {
    title: 'Luminol Coins',
    unavailable: 'Solde actuellement indisponible',
    review: 'Solde en cours de vérification',
    available: 'Solde disponible',
    unavailableBody:
      'Aucun solde vérifié ne peut être affiché pour le moment. L’académie confirmera les conditions des récompenses.',
    history: 'Historique des activités',
    historyBody: 'L’historique des activités n’est pas encore disponible ici.',
    nonCash: 'Les Coins sont des récompenses internes, sans valeur monétaire.',
  },
  ar: {
    title: 'عملات لومينول',
    unavailable: 'الرصيد غير متاح حاليًا',
    review: 'الرصيد قيد المراجعة',
    available: 'الرصيد المتاح',
    unavailableBody:
      'لا يمكن عرض رصيد موثّق حاليًا. ستؤكّد الأكاديمية شروط المكافآت.',
    history: 'سجل النشاط',
    historyBody: 'سجل النشاط غير متاح هنا بعد.',
    nonCash: 'العملات مكافآت داخلية وليست أموالًا.',
  },
} as const;
export function StudentCoinsStatus({
  locale,
  points,
}: {
  locale: Locale;
  points: LuminolPointsBalance | null;
}) {
  const t = copy[locale];
  return (
    <section className="account-card" aria-labelledby="points-title">
      <h2 id="points-title" className="student-coins-title">
        <StudentCoinIcon size={56} />
        <span>{t.title}</span>
      </h2>
      {points === null ? (
        <>
          <strong>{t.unavailable}</strong>
          <p>{t.unavailableBody}</p>
        </>
      ) : points.reviewRequired ? (
        <strong>{t.review}</strong>
      ) : (
        <strong>
          {t.available}: {formatLocalizedNumber(points.availablePoints, locale)}
        </strong>
      )}
      <p>{t.nonCash}</p>
      <h3>{t.history}</h3>
      <p>{t.historyBody}</p>
    </section>
  );
}
