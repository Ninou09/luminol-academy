'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { setCalmMode, useCalmMode } from '../lib/calm-mode';
import type { Locale } from '@luminol/localization';

import { AccessibilityMenu } from './accessibility-menu';
import { AssistantLauncher } from './assistant-launcher';
import styles from './site-dock.module.css';

export function SiteDock({
  whatsappHref,
  whatsappLabel,
  topLabel,
  calmLabel,
  a11yLabels,
  locale,
  assistantEnabled,
}: {
  locale: Locale;
  assistantEnabled: boolean;
  whatsappHref: string | null;
  whatsappLabel: string;
  topLabel: string;
  calmLabel: string;
  a11yLabels: {
    button: string;
    title: string;
    largeText: string;
    highContrast: string;
    close: string;
  };
}) {
  const calm = useCalmMode();
  const pathname = usePathname();
  const isHome = /^\/(?:ar|fr|en)?\/?$/.test(pathname);
  const dockRef = useRef<HTMLDivElement>(null);
  const [canGoUp, setCanGoUp] = useState(false);

  useEffect(() => {
    const sync = () => setCanGoUp(window.scrollY > 340);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, []);

  useEffect(() => {
    const dock = dockRef.current;
    const section = document.querySelector(
      '#consultation-enquiry, #contact-form, #top',
    );
    if (!dock || !section) return;
    const observer = new IntersectionObserver(([entry]) => {
      const visible = Boolean(entry?.isIntersecting);
      if (section.id === 'top') dock.toggleAttribute('data-at-hero', visible);
      else dock.toggleAttribute('data-at-form', visible);
    });
    observer.observe(section);
    return () => {
      observer.disconnect();
      dock.removeAttribute('data-at-form');
      dock.removeAttribute('data-at-hero');
    };
  }, [pathname]);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const mobile = window.matchMedia('(max-width: 640px)');
    let frame = 0;
    const check = () => {
      frame = 0;
      if (!mobile.matches) {
        dock.removeAttribute('data-obscures-control');
        return;
      }
      const controls =
        'main :is(a[href], button, input, select, textarea, summary)';
      const obstructs = Array.from(dock.children).some((item) => {
        const { left, right, top, bottom, width, height } =
          item.getBoundingClientRect();
        if (!width || !height) return false;
        return [left + 1, (left + right) / 2, right - 1].some((x) =>
          [top + 1, (top + bottom) / 2, bottom - 1].some((y) =>
            document
              .elementsFromPoint(x, y)
              .some((element) => element.closest(controls)),
          ),
        );
      });
      dock.toggleAttribute('data-obscures-control', obstructs);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(dock);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      dock.removeAttribute('data-obscures-control');
    };
  }, [pathname]);

  return (
    <div ref={dockRef} className={styles.dock} data-site-dock>
      {whatsappHref ? (
        <a
          className={styles.whatsapp}
          href={whatsappHref}
          target="_blank"
          rel="noopener"
          aria-label={whatsappLabel}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z"
            />
          </svg>
        </a>
      ) : null}
      {assistantEnabled ? (
        <AssistantLauncher locale={locale} whatsappHref={whatsappHref} />
      ) : null}
      {!isHome && (
        <AccessibilityMenu
          labels={a11yLabels}
          calm={calm}
          calmLabel={calmLabel}
          onCalmChange={() => setCalmMode(!calm)}
        />
      )}
      {canGoUp && (
        <button
          type="button"
          className={styles.backTop}
          aria-label={topLabel}
          title={topLabel}
          onClick={() => {
            document
              .querySelector('header [data-academy-logo]')
              ?.closest('a')
              ?.focus({ preventScroll: true });
            window.scrollTo({
              top: 0,
              behavior:
                calm ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
            });
          }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M12 19V5m-6 6 6-6 6 6" />
          </svg>
        </button>
      )}
    </div>
  );
}
