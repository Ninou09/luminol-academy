'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { type Locale } from '@luminol/localization';
import { EnquiryForm } from './enquiry-form';
import type { getPublicCopy } from '../lib/public-localization';
import type { PublicEnquirySchool } from '../lib/programme-enquiry';
import {
  programmeInterestCopy,
  type ProgrammeInterestSource,
  type ProgrammeInterestIntent,
} from '../lib/native-waitlist';
import styles from './native-waitlist-dialog.module.css';

export function NativeWaitlistDialog({
  locale,
  copy,
  className,
  label,
  title,
  href,
  preview,
  programme,
  intent = 'waitlist',
}: {
  locale: Locale;
  copy: ReturnType<typeof getPublicCopy>['form'];
  className?: string | undefined;
  label: string;
  title: string;
  href: string;
  preview: boolean;
  programme?: {
    slug: string;
    school: PublicEnquirySchool;
    source?: ProgrammeInterestSource;
  };
  intent?: ProgrammeInterestIntent;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const heading = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState(false);
  const [mountedForm, setMountedForm] = useState(false);
  // Desktop and mobile browsers disagree on whether an on-screen keyboard
  // changes the layout viewport. Use the actual visible viewport only while
  // open, without moving or resizing the page behind the native dialog.
  useEffect(() => {
    if (!opened) return;
    const modal = dialog.current;
    const viewport = window.visualViewport;
    if (!modal || !viewport) return;
    const sync = () => {
      modal.style.setProperty(
        '--waitlist-available-height',
        `${Math.floor(viewport.height)}px`,
      );
      modal.style.setProperty(
        '--waitlist-visible-top',
        `${Math.round(viewport.offsetTop)}px`,
      );
      modal.dataset.compactHeight = String(viewport.height < 480);
    };
    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
      modal.style.removeProperty('--waitlist-available-height');
      modal.style.removeProperty('--waitlist-visible-top');
      delete modal.dataset.compactHeight;
    };
  }, [opened]);
  const close = { en: 'Close', fr: 'Fermer', ar: 'إغلاق' }[locale];
  const presentation = {
    en: {
      section: 'Programme enquiries',
      badge: 'Interest request',
      contact: 'Direct contact with the academy team',
      next: 'Contact details & participation',
      note: 'No payment or booking at this stage',
    },
    fr: {
      section: 'Demandes de formation',
      badge: 'Demande d’intérêt',
      contact: 'Contact direct avec l’équipe de l’académie',
      next: 'Coordonnées et participation',
      note: 'Aucun paiement ni réservation à ce stade',
    },
    ar: {
      section: 'طلبات البرامج التدريبية',
      badge: 'طلب اهتمام',
      contact: 'تواصل مباشر مع فريق الأكاديمية',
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
        data-programme-enquiry-action={programme ? true : undefined}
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
          setMountedForm(true);
          setOpened(true);
          dialog.current.showModal();
          closeButton.current?.focus({ preventScroll: true });
        }}
      >
        {label} <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
      </a>
      <dialog
        ref={dialog}
        className={styles.dialog}
        data-waitlist-scroll-lock
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        aria-labelledby={heading}
        data-programme-interest={programme?.slug}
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
            <p className={styles.badge}>
              {programme && intent === 'interest'
                ? programmeInterestCopy[locale].title
                : presentation.badge}
            </p>
          </div>
          <button
            type="button"
            ref={closeButton}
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
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 20v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M12 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span>{presentation.next}</span>
            <span className={styles.rule} aria-hidden="true" />
          </div>
          {mountedForm && (
            <EnquiryForm
              key={heading}
              locale={locale}
              copy={copy}
              initialSchool={programme?.school ?? 'TRAINING'}
              initialProgrammeSlug={programme?.slug}
              programmeInterest={
                programme
                  ? (programme.source ?? 'published-programme')
                  : undefined
              }
              programmeIntent={intent}
              nativeWaitlist={!programme}
              readOnlyPreview={preview}
              confirmInPlace
              headingId={heading + '-form'}
              embedded
            />
          )}
        </div>
        <div className={styles.footer}>
          <span>
            <span aria-hidden="true">✧</span> {presentation.note}
          </span>
          <span className={styles.footerDivider} aria-hidden="true" />
          <span className={styles.footerContact}>{presentation.contact}</span>
        </div>
      </dialog>
    </>
  );
}
