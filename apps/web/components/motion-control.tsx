'use client';
import type { Locale } from '@luminol/localization';
import { useCalmMode, useMotionAllowed, setCalmMode } from '../lib/calm-mode';
export function MotionControl({ locale }: { locale: Locale }) {
  const paused = useCalmMode();
  const allowed = useMotionAllowed();
  if (!paused && !allowed) return null;
  const label = paused
    ? {
        en: 'Resume motion',
        ar: 'استئناف الحركة',
        fr: 'Reprendre les animations',
      }
    : {
        en: 'Pause motion',
        ar: 'إيقاف الحركة مؤقتًا',
        fr: 'Suspendre les animations',
      };
  return (
    <button
      type="button"
      data-motion-control=""
      title={label[locale]}
      aria-label={label[locale]}
      onClick={() => setCalmMode(!paused)}
    >
      {paused ? '▶' : 'Ⅱ'}
    </button>
  );
}
