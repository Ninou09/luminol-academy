'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

import type { getPolicyLinks, policyUi } from '../lib/policy-navigation';
import type { Locale } from '@luminol/localization';
import styles from './footer-policy-links.module.css';

type PolicyLink = ReturnType<typeof getPolicyLinks>[number];

export function FooterPolicyLinks({
  items,
  text,
}: {
  items: PolicyLink[];
  text: (typeof policyUi)[Locale];
}) {
  const [selected, setSelected] = useState<PolicyLink | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const titleId = useId();
  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  return (
    <>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-haspopup="dialog"
              onClick={(event) => {
                // Preserve native new-tab, copy-link and no-JavaScript navigation.
                if (
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.altKey ||
                  event.shiftKey ||
                  !dialog.current?.showModal
                )
                  return;
                event.preventDefault();
                trigger.current = event.currentTarget;
                setSelected(item);
              }}
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        onClose={() => {
          setSelected(null);
          if (trigger.current?.isConnected)
            trigger.current.focus({ preventScroll: true });
        }}
      >
        {selected && (
          <div className={styles.sheet}>
            <div className={styles.bar}>
              <span>{text.preview}</span>
              <button
                type="button"
                aria-label={text.close}
                onClick={() => dialog.current?.close()}
              >
                <svg
                  width="20"
                  height="20"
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
            <div className={styles.copy}>
              <h2 id={titleId}>{selected.title}</h2>
              <p>{selected.excerpt}</p>
            </div>
            <Link
              className={styles.full}
              href={selected.href}
              onNavigate={() => dialog.current?.close()}
            >
              {text.full} <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </dialog>
    </>
  );
}
