'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import styles from './public-consent.module.css';

import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import {
  analyticsChoiceChange,
  getAnalyticsChoice,
  storeAnalyticsChoice,
  installPublicAnalytics,
  trackPublicAction,
  trackPublicEvent,
  publicEvents,
} from '../lib/public-analytics-events';

function subscribe(update: () => void) {
  window.addEventListener(analyticsChoiceChange, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(analyticsChoiceChange, update);
    window.removeEventListener('storage', update);
  };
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
  const choice = useSyncExternalStore(
    subscribe,
    getAnalyticsChoice,
    () => null,
  );
  const text = labels[locale];
  return (
    <>
      <div className={styles.actions}>
        <button type="button" onClick={() => storeAnalyticsChoice('declined')}>
          {text.decline}
        </button>
        <button type="button" onClick={() => storeAnalyticsChoice('accepted')}>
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
  const choice = useSyncExternalStore(
    subscribe,
    getAnalyticsChoice,
    () => null,
  );
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const text = labels[locale];

  const pathname = usePathname();
  const lastProgramme = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || choice !== 'accepted') return;
    installPublicAnalytics(window);
    const track = (event: MouseEvent) => {
      const anchor =
        event.target instanceof Element &&
        event.target.closest('a[data-public-action]');
      if (anchor) trackPublicAction(anchor.getAttribute('data-public-action'));
    };
    document.addEventListener('click', track, true);
    return () => document.removeEventListener('click', track, true);
  }, [choice, enabled]);

  useEffect(() => {
    if (!enabled || choice !== 'accepted') return;
    if (
      !pathname ||
      !/^\/(?:en|fr|ar)\/programmes\/(?!compare(?:\/|$))[^/]+\/?$/.test(
        pathname,
      )
    ) {
      lastProgramme.current = null;
      return;
    }
    if (
      lastProgramme.current !== pathname &&
      document.querySelector('[data-edition="programmes-slug"]') &&
      trackPublicEvent(publicEvents.programmeViewed)
    ) {
      lastProgramme.current = pathname;
    }
  }, [choice, enabled, pathname]);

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
