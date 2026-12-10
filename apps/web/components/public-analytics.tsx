'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import styles from './public-consent.module.css';

const key = 'luminol:analytics-choice:v1';
const change = 'luminol:analytics-choice';
type Choice = 'accepted' | 'declined';
let current: Choice | null = null;
type AnalyticsWindow = Window & {
  va?: (command: string, value: unknown) => void;
  vaq?: unknown[][];
};

function getChoice(): Choice | null {
  try {
    const value = localStorage.getItem(key);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return current;
  }
}

function subscribe(update: () => void) {
  window.addEventListener(change, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(change, update);
    window.removeEventListener('storage', update);
  };
}

function storeChoice(choice: Choice) {
  current = choice;
  try {
    localStorage.setItem(key, choice);
  } catch {
    // Optional tracking requires an affirmative choice on every navigation.
  }
  window.dispatchEvent(new Event(change));
}

const labels = {
  en: {
    title: 'Privacy choices',
    summary:
      'We remember your language. Optional analytics measure site usage with your permission.',
    accept: 'Allow analytics',
    decline: 'Essential only',
    more: 'Cookie policy',
    enabled: 'Analytics allowed',
    disabled: 'Essential only selected',
  },
  fr: {
    title: 'Préférences de confidentialité',
    summary:
      'Nous mémorisons votre langue. Les statistiques facultatives nécessitent votre accord.',
    accept: 'Autoriser les statistiques',
    decline: 'Essentiels uniquement',
    more: 'Politique de cookies',
    enabled: 'Statistiques autorisées',
    disabled: 'Cookies essentiels uniquement',
  },
  ar: {
    title: 'خيارات الخصوصية',
    summary:
      'نحفظ اختيار اللغة. إحصاءات استخدام الموقع اختيارية وتتطلب موافقتك.',
    accept: 'السماح بالإحصاءات',
    decline: 'الضروري فقط',
    more: 'سياسة ملفات تعريف الارتباط',
    enabled: 'تم السماح بالإحصاءات',
    disabled: 'الملفات الضرورية فقط',
  },
} as const;

export function ConsentControls({ locale }: { locale: Locale }) {
  const choice = useSyncExternalStore(subscribe, getChoice, () => null);
  const text = labels[locale];
  return (
    <>
      <div className={styles.actions}>
        <button type="button" onClick={() => storeChoice('declined')}>
          {text.decline}
        </button>
        <button type="button" onClick={() => storeChoice('accepted')}>
          {text.accept}
        </button>
      </div>
      <span role="status">
        {choice === 'accepted'
          ? text.enabled
          : choice === 'declined'
            ? text.disabled
            : ''}
      </span>
    </>
  );
}

export function PublicAnalytics({
  locale,
  enabled,
}: {
  locale: Locale;
  enabled: boolean;
}) {
  const choice = useSyncExternalStore(subscribe, getChoice, () => null);
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const text = labels[locale];

  useEffect(() => {
    if (!enabled || choice !== 'accepted') return;
    const target = window as AnalyticsWindow;
    if (!document.getElementById('luminol-analytics')) {
      target.va ??= (...args) => {
        (target.vaq ??= []).push(args);
      };
      target.va('beforeSend', (event: { url: string; type: string }) => {
        if (getChoice() !== 'accepted') return null;
        try {
          const url = new URL(event.url, location.origin);
          if (
            url.origin !== location.origin ||
            /\/(?:certificates|newsletter\/unsubscribe)(?:\/|$)/.test(
              url.pathname,
            )
          )
            return null;
          url.search = '';
          url.hash = '';
          return { type: event.type, url: url.href };
        } catch {
          return null;
        }
      });
      const script = document.createElement('script');
      script.id = 'luminol-analytics';
      script.src = '/_vercel/insights/script.js';
      script.async = true;
      document.head.append(script);
    }
    const track = (event: MouseEvent) => {
      const anchor =
        event.target instanceof Element &&
        event.target.closest('a[data-public-action]');
      const name = anchor && anchor.getAttribute('data-public-action');
      if (
        name &&
        [
          'Programme opened',
          'Programme enquiry opened',
          'Event registration',
          'Calendar download',
        ].includes(name)
      ) {
        target.va?.('event', { name });
      }
    };
    document.addEventListener('click', track, true);
    return () => document.removeEventListener('click', track, true);
  }, [choice, enabled]);

  if (!enabled || !hydrated || choice) return null;
  return (
    <aside className={styles.banner} aria-label={text.title}>
      <strong>{text.title}</strong>
      <p>
        {text.summary}{' '}
        <Link href={localizeHref(locale, '/legal/cookies')}>{text.more}</Link>
      </p>
      <ConsentControls locale={locale} />
    </aside>
  );
}
