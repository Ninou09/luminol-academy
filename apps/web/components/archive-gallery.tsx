import type { Locale } from '@luminol/localization';

import type { PeoplePhoto } from '../lib/people-photos';
import { PhotoCard } from './live-photo';
import styles from './archive-gallery.module.css';

export function ArchiveGallery({
  id,
  title,
  introduction,
  captions,
  locale,
  photos,
}: {
  id: string;
  title: string;
  introduction?: string;
  captions?: readonly string[];
  locale: Locale;
  photos: readonly PeoplePhoto[];
}) {
  const isFourPhotoSpread = Boolean(introduction) && photos.length === 4;

  return (
    <section
      className={styles.gallery}
      aria-labelledby={id}
      data-editorial-gallery={Boolean(introduction) || undefined}
      data-gallery-spread={isFourPhotoSpread || undefined}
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
              isFourPhotoSpread
                ? index === 0
                  ? '(max-width: 900px) 46vw, (max-width: 1450px) 44vw, 660px'
                  : '(max-width: 900px) 46vw, (max-width: 1450px) 23vw, 330px'
                : introduction && index === 0
                  ? '(max-width: 625px) 92vw, (max-width: 859px) 44vw, (max-width: 1320px) 40vw, 540px'
                  : '(max-width: 625px) 46vw, (max-width: 1000px) 31vw, 420px'
            }
          />
        ))}
      </div>
    </section>
  );
}
