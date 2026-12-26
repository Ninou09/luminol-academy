'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { type Locale } from '@luminol/localization';
import Image from 'next/image';
import { EnquiryForm } from './enquiry-form';
import {
  getProgrammeVisual,
  programmeVisualCopy,
} from '../lib/programme-visuals';
import { AcademyLogo } from './academy-logo';
import type { getPublicCopy } from '../lib/public-localization';
import type { PublicEnquirySchool } from '../lib/programme-enquiry';
import {
  getProgrammeCover,
  programmeCoverCredit,
} from '../lib/programme-covers';
import {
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
  const description = useId();
  const mediaDescription = useId();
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
  const eventWaitlist = !programme;
  const waitlist = eventWaitlist || intent === 'waitlist';
  const courseCover = getProgrammeCover(
    programme?.slug ?? 'short-term-therapies',
  );
  const visual = getProgrammeVisual(programme?.slug ?? 'short-term-therapies');
  const coverCredit = visual
    ? {
        source: 'AI-generated conceptual still life',
        license: 'Luminol Academy site illustration',
      }
    : (courseCover?.credit ?? programmeCoverCredit);
  const archiveCredit =
    !visual && courseCover?.credit?.source.startsWith('Luminol Academy /')
      ? courseCover.credit.label[locale]
      : null;
  const close = { en: 'Close', fr: 'Fermer', ar: 'إغلاق' }[locale];
  const presentation = {
    en: {
      section: 'Programme enquiries',
      interest: 'Request programme information',
      waitlist: 'Join the waitlist',
      course: 'Selected programme',
      next: 'Contact details',
      whatNext: 'What happens next?',
      review: 'The academy team reviews your request.',
      reply: 'You hear back through your preferred contact method.',
      note: 'No payment or booking at this stage',
      privacy: 'Your contact details are used to reply to this enquiry.',
    },
    fr: {
      section: 'Demandes de formation',
      interest: 'Demander des informations',
      waitlist: 'Rejoindre la liste d’attente',
      course: 'Programme sélectionné',
      next: 'Vos coordonnées',
      whatNext: 'Et ensuite ?',
      review: 'L’équipe de l’académie étudie votre demande.',
      reply: 'Elle vous répond par le moyen de contact choisi.',
      note: 'Aucun paiement ni réservation à ce stade',
      privacy: 'Vos coordonnées servent à répondre à cette demande.',
    },
    ar: {
      section: 'طلبات البرامج التدريبية',
      interest: 'طلب معلومات عن البرنامج',
      waitlist: 'الانضمام إلى قائمة الانتظار',
      course: 'البرنامج المختار',
      next: 'بيانات التواصل',
      whatNext: 'ماذا يحدث بعد ذلك؟',
      review: 'يراجع فريق الأكاديمية طلبك.',
      reply: 'يتواصل معك الفريق عبر وسيلة التواصل التي تختارها.',
      note: 'لا دفع ولا حجز في هذه المرحلة',
      privacy: 'تُستخدم بيانات التواصل للردّ على هذا الطلب.',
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
        aria-describedby={description}
        data-programme-interest={programme?.slug}
        onClose={() => {
          setOpened(false);
          trigger.current?.focus();
        }}
      >
        <div className={styles.header}>
          <div className={styles.heading}>
            <p className={styles.eyebrow}>
              <AcademyLogo className={styles.dialogLogo ?? ''} />
              <span className={styles.separator} aria-hidden="true" />
              <span className={styles.section}>{presentation.section}</span>
            </p>
            <p className={styles.badge} data-enquiry-intent>
              {waitlist ? presentation.waitlist : presentation.interest}
            </p>
            <h2 id={heading}>{title}</h2>
          </div>
          <button
            type="button"
            ref={closeButton}
            className={styles.close}
            aria-label={close}
            onClick={() => dialog.current?.close()}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="m6 6 12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className={styles.body} data-waitlist-scroll data-lenis-prevent>
          <div className={styles.interior}>
            <div className={styles.context} data-enquiry-context>
              <p className={styles.contextLabel}>{presentation.course}</p>
              {visual || courseCover ? (
                <>
                  <figure
                    className={styles.cover}
                    aria-describedby={
                      archiveCredit ? mediaDescription : undefined
                    }
                    data-media-source={coverCredit.source}
                    data-media-license={coverCredit.license}
                    data-media-crop={
                      visual
                        ? 'center-center'
                        : (courseCover?.credit?.crop ?? 'center-center')
                    }
                  >
                    {mountedForm && (
                      <Image
                        src={visual?.src ?? courseCover!.src}
                        alt={
                          visual
                            ? programmeVisualCopy[locale].illustration
                            : courseCover!.alt[locale]
                        }
                        width={visual ? 1200 : courseCover!.width}
                        height={visual ? 800 : courseCover!.height}
                        sizes="240px"
                        className={styles.coverImage}
                      />
                    )}
                  </figure>
                  {archiveCredit ? (
                    <p
                      id={mediaDescription}
                      className={styles.contextCredit}
                      data-programme-form-media-note
                    >
                      {archiveCredit}
                    </p>
                  ) : null}
                </>
              ) : (
                <div className={styles.contextEmblem} aria-hidden="true">
                  <span>✦</span>
                </div>
              )}
              <p className={styles.contextTitle}>{presentation.whatNext}</p>
              <ol className={styles.nextSteps}>
                <li>
                  <span aria-hidden="true">01</span>
                  {presentation.review}
                </li>
                <li>
                  <span aria-hidden="true">02</span>
                  {presentation.reply}
                </li>
              </ol>
              <p className={styles.contextPrivacy}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 3 4 6v5c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6l-8-3Z M9 12l2 2 4-4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {presentation.privacy}
              </p>
            </div>
            <div className={styles.formPanel}>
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
          </div>
        </div>
        <p id={description} className={styles.footer}>
          <span className={styles.footerIcon} aria-hidden="true">
            ✧
          </span>
          {presentation.note}
        </p>
      </dialog>
    </>
  );
}
