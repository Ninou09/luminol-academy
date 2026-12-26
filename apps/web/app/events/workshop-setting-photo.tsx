'use client';

import type { Locale } from '@luminol/localization';
import { useId, useState } from 'react';
import Image from 'next/image';
import {
  illustrativePhotoCredit,
  type PeoplePhoto,
} from '../../lib/people-photos';
import styles from './page.module.css';

const copy = {
  en: { next: 'Show next photo', previous: 'Show previous photo', of: 'of' },
  fr: {
    next: 'Afficher la photo suivante',
    previous: 'Afficher la photo précédente',
    of: 'sur',
  },
  ar: { next: 'عرض الصورة التالية', previous: 'عرض الصورة السابقة', of: 'من' },
} as const;

/** A two-photo editorial card, no automatic rotation or duplicate headings. */
export function WorkshopSettingPhoto({
  locale,
  label,
  photos,
}: {
  locale: Locale;
  label: string;
  photos: readonly [PeoplePhoto, PeoplePhoto];
}) {
  const [selected, setSelected] = useState<0 | 1>(0);
  const titleId = useId();
  const photo = photos[selected];
  const toggleLabel =
    selected === 0 ? copy[locale].next : copy[locale].previous;
  const arrow = (selected === 0) === (locale !== 'ar') ? '→' : '←';
  return (
    <article
      className={styles.settingAlbum}
      aria-labelledby={titleId}
      data-workshop-setting
    >
      <h3 id={titleId}>{label}</h3>
      <div className={styles.settingVisual}>
        <figure
          key={photo.src}
          className={styles.settingPhoto}
          data-media-source={illustrativePhotoCredit.source}
          data-media-license={illustrativePhotoCredit.license}
          data-media-crop="center-center"
        >
          <Image
            src={photo.src}
            alt={photo.alt[locale]}
            width={photo.width}
            height={photo.height}
            sizes="(max-width: 760px) 92vw, 46vw"
            quality={90}
          />
        </figure>
        <button
          type="button"
          className={styles.settingSwitch}
          aria-label={`${label}: ${toggleLabel}`}
          onClick={() => setSelected((value) => (value === 0 ? 1 : 0))}
        >
          <span aria-hidden="true">{arrow}</span>
        </button>
      </div>
      <p
        className={styles.settingPosition}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <span
          aria-hidden="true"
          className={selected === 0 ? styles.currentDot : undefined}
        />
        <span
          aria-hidden="true"
          className={selected === 1 ? styles.currentDot : undefined}
        />
        <span className={styles.positionLabel}>
          {selected + 1} {copy[locale].of} {photos.length}
        </span>
      </p>
    </article>
  );
}
