'use client';

import type { Locale } from '@luminol/localization';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import styles from './assistant-chat.module.css';

const ChatPanel = dynamic(
  () => import('./assistant-chat').then(({ AssistantChat }) => AssistantChat),
  { ssr: false },
);

// The launcher is visible in server HTML before React can handle clicks.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

const labels = {
  en: { open: 'Ask Luminol Assistant', close: 'Close the assistant' },
  fr: { open: 'Demander à l’assistant Luminol', close: 'Fermer l’assistant' },
  ar: { open: 'اسأل مساعد لومينول', close: 'إغلاق المساعد' },
} as const;

export function AssistantLauncher({
  locale,
  whatsappHref,
}: {
  locale: Locale;
  whatsappHref: string | null;
}) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const pathname = usePathname();
  const [mobileAnchor, setMobileAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 640px)');
    const sync = () =>
      setMobileAnchor(
        mobile.matches
          ? document.querySelector<HTMLElement>('[data-assistant-header]')
          : null,
      );
    sync();
    mobile.addEventListener('change', sync);
    return () => mobile.removeEventListener('change', sync);
  }, [pathname]);
  const button = useRef<HTMLButtonElement>(null);
  const [started, setStarted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const text = labels[locale];
  const close = useCallback(() => {
    setExpanded(false);
    button.current?.focus();
  }, []);
  const launcher = (
    <button
      ref={button}
      type="button"
      disabled={!ready}
      className={styles.launcher}
      aria-expanded={expanded}
      aria-controls={expanded ? 'luminol-assistant' : undefined}
      aria-label={expanded ? text.close : text.open}
      onClick={() => {
        if (expanded) close();
        else {
          setStarted(true);
          setExpanded(true);
        }
      }}
    >
      <Image
        src="/media/people/ai-assistant-avatar.webp"
        alt=""
        width={56}
        height={56}
      />
      <span className={styles.pulse} aria-hidden="true" />
    </button>
  );
  return (
    <div
      className={styles.root}
      data-assistant-launcher-root
      data-assistant-expanded={expanded || undefined}
    >
      {mobileAnchor ? createPortal(launcher, mobileAnchor) : launcher}
      {started && (
        <ChatPanel
          locale={locale}
          whatsappHref={whatsappHref}
          open={expanded}
          onClose={close}
        />
      )}
    </div>
  );
}
