import Image from 'next/image';
import type { Locale } from '@luminol/localization';
import {
  illustrativePhotoCredit,
  type PeoplePhoto,
} from '../lib/people-photos';
import styles from './curated-media.module.css';

const label = {
  en: 'Created with AI · not a session photo',
  fr: 'Créé avec l’IA · pas une photo de séance',
  ar: 'أُنشئت بالذكاء الاصطناعي · ليست صورة لجلسة فعلية',
} as const;

export function CuratedMedia({
  photos,
  locale,
  title,
}: {
  photos: readonly PeoplePhoto[];
  locale: Locale;
  title?: string;
}) {
  if (!photos.length) return null;
  return (
    <section
      className={styles.media}
      data-curated-media
      aria-label={title ?? label[locale]}
    >
      {title ? <h2>{title}</h2> : null}
      <div className={styles.grid}>
        {photos.map((photo) => (
          <figure
            key={photo.src}
            className={styles.frame}
            data-programme-photo-reveal
            data-media-source={illustrativePhotoCredit.source}
            data-media-license={illustrativePhotoCredit.license}
            data-media-crop="full-frame"
            style={{
              maxInlineSize: Math.min(640, Math.floor(photo.width / 2)),
            }}
          >
            <Image
              src={photo.src}
              alt={photo.alt[locale]}
              width={photo.width}
              height={photo.height}
              quality={90}
              sizes={`(max-width: 700px) 90vw, ${Math.min(640, Math.floor(photo.width / 2))}px`}
            />
            <figcaption>{label[locale]}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
