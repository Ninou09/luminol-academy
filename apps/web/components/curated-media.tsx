import Image from 'next/image';
import type { Locale } from '@luminol/localization';
import {
  illustrativePhotoCredit,
  type PeoplePhoto,
} from '../lib/people-photos';
import styles from './curated-media.module.css';

const label = {
  en: 'Example learning scenes',
  fr: 'Exemples de situations d’apprentissage',
  ar: 'أمثلة على مواقف التعلّم',
} as const;

// One visible media note per collection, rather than a caption on every image.
const provenance = {
  en: 'Example learning scenes',
  fr: 'Exemples de situations d’apprentissage',
  ar: 'أمثلة على مواقف التعلّم',
} as const;

export function CuratedMediaNote({ locale }: { locale: Locale }) {
  return (
    <p className={styles.provenance} data-media-note>
      {provenance[locale]}
    </p>
  );
}

export function CuratedMedia({
  photos,
  locale,
  title,
  existingProvenanceId,
}: {
  photos: readonly PeoplePhoto[];
  locale: Locale;
  title?: string;
  /** Reference an existing, visible note only when it covers these same photos. */
  existingProvenanceId?: string | undefined;
}) {
  if (!photos.length) return null;
  return (
    <section
      className={styles.media}
      data-curated-media
      aria-label={title ?? label[locale]}
      aria-describedby={existingProvenanceId}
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
          </figure>
        ))}
      </div>
      {existingProvenanceId ? null : <CuratedMediaNote locale={locale} />}
    </section>
  );
}
