'use client';

import { usePathname } from 'next/navigation';
import { GoldWeave } from '../components/gold-weave';

const messages = {
  en: ['This page could not load', 'Try again'],
  fr: ['Impossible de charger cette page', 'Réessayer'],
  ar: ['تعذّر تحميل هذه الصفحة', 'إعادة المحاولة'],
} as const;

export default function ErrorPage({ retry }: { retry: () => void }) {
  const segment = usePathname().split('/')[1];
  const [title, label] =
    messages[segment === 'ar' || segment === 'fr' ? segment : 'en'];
  return (
    <main id="main-content" className="edition-error">
      <GoldWeave form="psychology" />
      <h1>{title}</h1>
      <button type="button" onClick={() => retry()}>
        {label}
      </button>
    </main>
  );
}
