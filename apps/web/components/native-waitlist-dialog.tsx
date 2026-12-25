'use client';

import { useId, useRef, useState } from 'react';
import { type Locale } from '@luminol/localization';
import { EnquiryForm } from './enquiry-form';
import type { getPublicCopy } from '../lib/public-localization';
import styles from './native-waitlist-dialog.module.css';

export function NativeWaitlistDialog({
  locale,
  copy,
  className,
  label,
  title,
  href,
  preview,
}: {
  locale: Locale;
  copy: ReturnType<typeof getPublicCopy>['form'];
  className?: string | undefined;
  label: string;
  title: string;
  href: string;
  preview: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const heading = useId();
  const [opened, setOpened] = useState(false);
  const close = { en: 'Close', fr: 'Fermer', ar: 'إغلاق' }[locale];
  return (
    <>
      <a
        ref={trigger}
        href={href}
        className={className}
        aria-label={`${label} · ${title}`}
        aria-haspopup="dialog"
        data-editorial-primary
        onClick={(event) => {
          if (
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey ||
            !dialog.current?.showModal
          )
            return;
          event.preventDefault();
          setOpened(true);
          dialog.current.showModal();
        }}
      >
        {label} <span className="external-arrow" aria-hidden="true" />
      </a>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={heading}
        onClose={() => {
          setOpened(false);
          trigger.current?.focus();
        }}
      >
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Luminol Academy</p>
            <h2 id={heading}>{title}</h2>
          </div>
          <button
            type="button"
            className={styles.close}
            aria-label={close}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {opened && (
          <EnquiryForm
            key={heading}
            locale={locale}
            copy={copy}
            initialSchool="TRAINING"
            nativeWaitlist
            readOnlyPreview={preview}
            headingId={heading + '-form'}
            embedded
          />
        )}
      </dialog>
    </>
  );
}
