import type { Locale } from '@luminol/localization';

import type { PeoplePhoto } from '../lib/people-photos';
import { PhotoCard } from './live-photo';
import styles from './archive-gallery.module.css';

export function ArchiveGallery({
  id,
  title,
  locale,
  photos,
}: {
  id: string;
  title: string;
  locale: Locale;
  photos: readonly PeoplePhoto[];
}) {
  return (
    <section className={styles.gallery} aria-labelledby={id} data-no-split>
      <h2 id={id}>{title}</h2>
      <div className={styles.grid}>
        {photos.map((photo) => (
          <PhotoCard
            key={photo.src}
            className={styles.photo}
            photo={photo}
            locale={locale}
            sizes="(max-width: 625px) 46vw, 22vw"
          />
        ))}
      </div>
    </section>
  );
}
