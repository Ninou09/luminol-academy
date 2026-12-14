'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import type { Locale } from '@luminol/localization';

import type { PeoplePhoto } from '../lib/people-photos';
import { PhotoCard } from './live-photo';
import styles from './archive-gallery.module.css';

export function ArchiveGallery({
  id,
  title,
  introduction,
  staggered = false,
  captions,
  locale,
  photos,
}: {
  id: string;
  title: string;
  introduction?: string;
  staggered?: boolean;
  captions?: readonly string[];
  locale: Locale;
  photos: readonly PeoplePhoto[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const current = active === null ? undefined : photos[active];
  const labels = {
    en: ['Enlarge', 'Previous photo', 'Next photo', 'Close album'],
    fr: ['Agrandir', 'Photo précédente', 'Photo suivante', 'Fermer l’album'],
    ar: ['تكبير', 'الصورة السابقة', 'الصورة التالية', 'إغلاق الألبوم'],
  }[locale];
  const arrow = locale === 'ar' ? -1 : 1;
  function step(delta: number) {
    setActive((i) => ((i ?? 0) + delta + photos.length) % photos.length);
  }
  const isFourPhotoSpread = Boolean(introduction) && photos.length === 4;

  return (
    <section
      className={styles.gallery}
      aria-labelledby={id}
      data-editorial-gallery={Boolean(introduction) || undefined}
      data-gallery-spread={isFourPhotoSpread || undefined}
      data-gallery-staggered={staggered || undefined}
      data-no-split
    >
      <h2 id={id}>{title}</h2>
      {introduction ? (
        <p className={styles.introduction}>{introduction}</p>
      ) : null}
      <div className={styles.grid}>
        {photos.map((photo, index) => (
          <PhotoCard
            key={photo.src}
            className={styles.photo}
            photo={photo}
            locale={locale}
            caption={captions?.[index] ?? false}
            sizes={
              staggered
                ? '(max-width: 900px) 46vw, (max-width: 1450px) 22vw, 320px'
                : isFourPhotoSpread
                  ? index === 0
                    ? '(max-width: 900px) 46vw, (max-width: 1450px) 44vw, 660px'
                    : '(max-width: 900px) 46vw, (max-width: 1450px) 23vw, 330px'
                  : introduction && index === 0
                    ? '(max-width: 625px) 92vw, (max-width: 859px) 44vw, (max-width: 1320px) 40vw, 540px'
                    : '(max-width: 625px) 46vw, (max-width: 1000px) 31vw, 420px'
            }
          >
            <button
              type="button"
              className={styles.open}
              aria-haspopup="dialog"
              aria-label={
                labels[0] + ' · ' + (captions?.[index] ?? photo.alt[locale])
              }
              onClick={() => {
                setActive(index);
                dialog.current?.showModal();
              }}
            >
              <span aria-hidden="true">⤢</span>
            </button>
          </PhotoCard>
        ))}
      </div>
      <dialog
        ref={dialog}
        data-lenis-prevent
        className={styles.viewer}
        aria-label={title}
        onClose={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            step(e.key === 'ArrowRight' ? arrow : -arrow);
          }
        }}
      >
        <div className={styles.tools}>
          <button type="button" aria-label={labels[1]} onClick={() => step(-1)}>
            {arrow === 1 ? '←' : '→'}
          </button>
          <bdi>
            {(active ?? 0) + 1} / {photos.length}
          </bdi>
          <button type="button" aria-label={labels[2]} onClick={() => step(1)}>
            {arrow === 1 ? '→' : '←'}
          </button>
          <button
            type="button"
            aria-label={labels[3]}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {current && (
          <Image
            key={current.src}
            unoptimized
            src={current.src}
            width={current.width}
            height={current.height}
            alt={current.alt[locale]}
            data-media-source={current.credit?.source}
            data-media-license={current.credit?.license}
            data-media-crop="contain"
          />
        )}
        <p aria-live="polite">{current?.alt[locale]}</p>
      </dialog>
    </section>
  );
}
