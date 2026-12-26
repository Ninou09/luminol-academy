import {
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import type { LuminolPointsBalance } from '@luminol/database';
const copy = {
  en: { label: 'Luminol Points', soon: 'Soon', review: 'Review' },
  fr: { label: 'Points Luminol', soon: 'Bientôt', review: 'Vérification' },
  ar: { label: 'نقاط لومينول', soon: 'قريبًا', review: 'قيد المراجعة' },
} as const;
export function StudentPointsBadge({
  locale,
  points = null,
  demo = false,
}: {
  locale: Locale;
  points?: LuminolPointsBalance | null;
  demo?: boolean;
}) {
  const t = copy[locale];
  const amount = demo
    ? formatLocalizedNumber(120, locale)
    : points
      ? points.reviewRequired
        ? t.review
        : formatLocalizedNumber(points.availablePoints, locale)
      : t.soon;
  return (
    <a
      className="student-points-badge"
      href={localizeHref(
        locale,
        demo
          ? '/student-demo?view=account'
          : points
            ? '/account#points-title'
            : '/account',
      )}
      aria-label={`${t.label}: ${amount}`}
    >
      <svg
        className="student-coin"
        aria-hidden="true"
        viewBox="0 0 32 32"
        fill="none"
      >
        <circle
          cx="16"
          cy="16"
          r="14.6"
          fill="#d5a74c"
          stroke="#8d6427"
          strokeWidth="1.3"
        />
        <circle
          cx="16"
          cy="16"
          r="11.5"
          fill="#f4db9b"
          stroke="#ac7b2e"
          strokeWidth=".9"
        />
        <path
          d="M16 7.5 18.1 13.9 24.5 16 18.1 18.1 16 24.5 13.9 18.1 7.5 16 13.9 13.9Z"
          fill="#9d742f"
        />
        <path
          d="M8.2 7.9C11 4.8 15 3.9 18.5 4.7"
          stroke="#fff4ce"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
      <span>
        <small>{t.label}</small>
        <strong>{amount}</strong>
      </span>
    </a>
  );
}
