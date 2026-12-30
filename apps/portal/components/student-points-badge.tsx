import {
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import type { LuminolPointsBalance } from '@luminol/database';
import { StudentCoinIcon } from './student-coin-icon';
const copy = {
  en: { label: 'Luminol Coins', soon: 'Unavailable', review: 'Review' },
  fr: { label: 'Luminol Coins', soon: 'Indisponible', review: 'Vérification' },
  ar: { label: 'عملات لومينول', soon: 'غير متاح', review: 'قيد المراجعة' },
} as const;
export function StudentPointsBadge({
  locale,
  points = null,
}: {
  locale: Locale;
  points?: LuminolPointsBalance | null;
}) {
  const t = copy[locale];
  const amount = points
    ? points.reviewRequired
      ? t.review
      : formatLocalizedNumber(points.availablePoints, locale)
    : t.soon;
  return (
    <a
      className="student-points-badge"
      href={localizeHref(locale, '/account#points-title')}
      aria-label={`${t.label}: ${amount}`}
    >
      <StudentCoinIcon />
      <span>
        <small>{t.label}</small>
        <strong>{amount}</strong>
      </span>
    </a>
  );
}
