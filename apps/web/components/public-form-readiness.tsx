'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

/** Never allow a native form submission while its JSON handler is unavailable. */
export function usePublicFormReady() {
  return useSyncExternalStore(subscribe, client, server);
}

const fallbackCopy = {
  en: [
    'Enable JavaScript to send this form, or',
    'contact the academy directly.',
  ],
  fr: [
    'Activez JavaScript pour envoyer ce formulaire ou',
    'contactez directement l’académie.',
  ],
  ar: ['فعّل جافاسكريبت لإرسال هذا النموذج أو', 'تواصل مباشرةً مع الأكاديمية.'],
} as const;

export function PublicFormFallback({ locale }: { locale: Locale }) {
  const [message, label] = fallbackCopy[locale];
  return (
    <p data-public-form-fallback>
      {message}{' '}
      <a href={localizeHref(locale, '/contact#contact-direct-title')}>
        {label}
      </a>
    </p>
  );
}
