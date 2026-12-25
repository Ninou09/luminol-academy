'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import styles from './public-consent.module.css';

import { usePathname } from 'next/navigation';
import {
  type AnalyticsChoice,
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
    title: 'Cookie preferences',
    manage: 'Manage cookie preferences',
    essential:
      'We remember your language on this browser. Optional analytics are off.',
    close: 'Close cookie preferences',
    done: 'Got it',
    summary:
      'We remember your language. Optional analytics measure site usage with your permission.',
    accept: 'Allow analytics',
    decline: 'Essential only',
    more: 'Cookie policy',
    enabled: 'Analytics allowed',
    disabled: 'Essential only selected',
  },
  fr: {
    title: 'Préférences de cookies',
    manage: 'Gérer mes préférences de cookies',
    essential:
      'Votre langue est mémorisée dans ce navigateur. Les statistiques facultatives sont désactivées.',
    close: 'Fermer les préférences de cookies',
    done: 'Compris',
    summary:
      'Nous mémorisons votre langue. Les statistiques facultatives nécessitent votre accord.',
    accept: 'Autoriser les statistiques',
    decline: 'Essentiels uniquement',
    more: 'Politique de cookies',
    enabled: 'Statistiques autorisées',
    disabled: 'Cookies essentiels uniquement',
  },
  ar: {
    title: 'تفضيلات ملفات تعريف الارتباط',
    manage: 'إدارة تفضيلات ملفات تعريف الارتباط',
    essential:
      'يحفظ هذا المتصفح اختيار اللغة. إحصاءات الاستخدام الاختيارية معطّلة.',
    close: 'إغلاق تفضيلات ملفات تعريف الارتباط',
    done: 'حسنًا',
    summary:
      'نحفظ اختيار اللغة. إحصاءات استخدام الموقع اختيارية وتتطلب موافقتك.',
    accept: 'السماح بالإحصاءات',
    decline: 'الضروري فقط',
    more: 'سياسة ملفات تعريف الارتباط',
    enabled: 'تم السماح بالإحصاءات',
    disabled: 'الملفات الضرورية فقط',
  },
} as const;

const openPreferences = 'luminol:open-cookie-preferences';
const panelId = 'luminol-cookie-preferences';

const subscribeHydration = () => () => {};
const hydratedSnapshot = () => true;
const serverSnapshot = () => false;

export function CookiePreferencesButton({ locale }: { locale: Locale }) {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    hydratedSnapshot,
    serverSnapshot,
  );
  if (!hydrated) return null;
  return (
    <button
      className={styles.manage}
      type="button"
      onClick={(event) => {
        const request = new CustomEvent(openPreferences, {
          detail: event.currentTarget,
          cancelable: true,
        });
        if (window.dispatchEvent(request))
          window.location.assign(
            localizeHref(locale, '/legal/cookies#cookie-preferences'),
          );
      }}
    >
      {labels[locale].manage}
    </button>
  );
}

export function ConsentControls({
  locale,
  onSelect = storeAnalyticsChoice,
}: {
  locale: Locale;
  onSelect?: (value: AnalyticsChoice) => void;
}) {
  const choice = useSyncExternalStore(
    subscribe,
    getAnalyticsChoice,
    () => null,
  );
  const text = labels[locale];
  return (
    <>
      <div className={styles.actions}>
        <button
          type="button"
          aria-pressed={choice === 'declined'}
          onClick={() => onSelect('declined')}
        >
          {text.decline}
        </button>
        <button
          type="button"
          aria-pressed={choice === 'accepted'}
          onClick={() => onSelect('accepted')}
        >
          {text.accept}
        </button>
      </div>
      <span className={styles.status} role="status">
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
    subscribeHydration,
    hydratedSnapshot,
    serverSnapshot,
  );
  const text = labels[locale];

  const [requested, setRequested] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const open = (event: Event) => {
      event.preventDefault();
      const source: unknown =
        event instanceof CustomEvent ? event.detail : null;
      trigger.current = source instanceof HTMLElement ? source : null;
      setRequested(true);
      if (panel.current) panel.current.focus({ preventScroll: true });
    };
    window.addEventListener(openPreferences, open);
    return () => window.removeEventListener(openPreferences, open);
  }, []);

  useEffect(() => {
    if (requested) panel.current?.focus({ preventScroll: true });
  }, [requested]);

  // A first-visit dismissal means essential only; closing an opened editor
  // leaves an existing decision unchanged. Never grant consent implicitly.
  function finish(value?: AnalyticsChoice) {
    if (value) storeAnalyticsChoice(value);
    else if (!getAnalyticsChoice()) storeAnalyticsChoice('declined');
    setRequested(false);
    if (trigger.current?.isConnected)
      trigger.current.focus({ preventScroll: true });
    else if (panel.current?.contains(document.activeElement))
      document.getElementById('main-content')?.focus({ preventScroll: true });
    trigger.current = null;
  }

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

  if (!hydrated || (choice && !requested)) return null;
  return (
    <aside
      ref={panel}
      id={panelId}
      className={styles.banner}
      tabIndex={-1}
      aria-labelledby={panelId + '-title'}
      aria-describedby={panelId + '-summary'}
      data-consent-mode={enabled ? 'optional' : 'essential'}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          finish();
        }
      }}
    >
      <div className={styles.head}>
        <strong id={panelId + '-title'}>{text.title}</strong>
        <button
          type="button"
          className={styles.close}
          aria-label={text.close}
          onClick={() => finish()}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <p id={panelId + '-summary'}>{enabled ? text.summary : text.essential}</p>
      <div className={styles.foot}>
        <Link
          href={localizeHref(locale, '/legal/cookies')}
          onNavigate={() => {
            setRequested(false);
            trigger.current = null;
          }}
        >
          {text.more}
        </Link>
        {enabled ? (
          <ConsentControls locale={locale} onSelect={finish} />
        ) : (
          <div className={styles.actions}>
            <button type="button" onClick={() => finish('declined')}>
              {choice === 'accepted' ? text.decline : text.done}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
