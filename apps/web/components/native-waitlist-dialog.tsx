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
  const presentation = {
    en: {
      section: 'Professional training',
      badge: 'Interest request',
      next: 'Contact details & participation',
      note: 'No payment or booking at this stage',
    },
    fr: {
      section: 'Formation professionnelle',
      badge: 'Demande d’intérêt',
      next: 'Coordonnées et participation',
      note: 'Aucun paiement ni réservation à ce stade',
    },
    ar: {
      section: 'التكوين المهني',
      badge: 'طلب اهتمام',
      next: 'بيانات التواصل والمشاركة',
      note: 'لا دفع ولا حجز في هذه المرحلة',
    },
  }[locale];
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
        data-waitlist-scroll-lock
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        aria-labelledby={heading}
        onClose={() => {
          setOpened(false);
          trigger.current?.focus();
        }}
      >
        <div className={styles.header}>
          <div className={styles.heading}>
            <p className={styles.eyebrow}>
              <span aria-hidden="true">✦</span> Luminol Academy{' '}
              <span className={styles.separator} aria-hidden="true" />{' '}
              {presentation.section}
            </p>
            <h2 id={heading}>{title}</h2>
            <p className={styles.badge}>{presentation.badge}</p>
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
        <div className={styles.body} data-waitlist-scroll data-lenis-prevent>
          <div className={styles.sectionLabel}>
            <span className={styles.marker} aria-hidden="true">
              01
            </span>
            <span>{presentation.next}</span>
            <span className={styles.rule} aria-hidden="true" />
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
        </div>
        <div className={styles.footer}>
          <span aria-hidden="true">✧</span> {presentation.note}
        </div>
      </dialog>
    </>
  );
}
