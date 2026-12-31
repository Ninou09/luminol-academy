import type { Locale } from '@luminol/localization';
import Image from 'next/image';

import {
  illustrativePhotoCredit,
  photoCreditCaption,
  type PeoplePhoto,
} from '../lib/people-photos';
import bandStyles from './psychology-art.module.css';
import styles from './live-photo.module.css';

function classes(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

/** A wide cinematic band of a living photo, opening as you scroll. */
export function PhotoBand({
  photo,
  locale,
  reveal = 'zoom',
  className,
  sizes = '100vw',
  priority = false,
}: {
  photo: PeoplePhoto;
  locale: Locale;
  reveal?: 'zoom' | 'portal' | 'curtain' | 'editorial';
  className?: string | undefined;
  sizes?: string;
  priority?: boolean;
}) {
  const credit = photo.credit ?? illustrativePhotoCredit;
  return (
    <figure
      className={classes(
        bandStyles.band,
        reveal === 'portal' && bandStyles.portal,
        reveal === 'curtain' && bandStyles.curtain,
        styles.band,
        className,
      )}
      data-band-reveal={reveal}
      data-band-timed={reveal !== 'editorial' || undefined}
      data-no-reveal
      data-media-source={credit.source}
      data-media-license={credit.license}
      data-media-crop={photo.credit?.crop ?? 'center-center'}
    >
      <div className={bandStyles.bandInner}>
        <Image
          className={bandStyles.bandImage}
          data-photo-presentation={reveal === 'editorial' ? undefined : reveal}
          src={photo.src}
          alt={photo.alt[locale]}
          width={photo.width}
          height={photo.height}
          sizes={sizes}
          quality={90}
          priority={priority}
        />
      </div>
      {reveal !== 'editorial' && (
        <>
          <span className={bandStyles.bandVeil} aria-hidden="true" />
          <span className={bandStyles.bandSheen} aria-hidden="true" />
        </>
      )}
    </figure>
  );
}

/** A framed portrait photo with gentle 3D tilt, light glare. */
export function PhotoCard({
  photo,
  locale,
  className,
  sizes = '(max-width: 900px) 100vw, 40vw',
  priority = false,
  children,
  caption = false,
}: {
  photo: PeoplePhoto;
  locale: Locale;
  className?: string | undefined;
  sizes?: string;
  priority?: boolean;
  children?: React.ReactNode;
  caption?: boolean | string;
}) {
  const credit = photo.credit ?? illustrativePhotoCredit;
  const visibleCaption =
    typeof caption === 'string'
      ? caption
      : caption
        ? photoCreditCaption(photo, locale)
        : null;
  return (
    <figure
      className={classes(
        styles.card,
        photo.credit && styles.archive,
        className,
      )}
      data-tilt={photo.credit ? undefined : '6'}
      data-no-reveal={Boolean(photo.credit) || undefined}
      data-media-source={credit.source}
      data-media-license={credit.license}
      data-media-crop={photo.credit?.crop ?? 'center-center'}
    >
      <Image
        className={styles.cardImage}
        src={photo.src}
        alt={photo.alt[locale]}
        fill
        sizes={sizes}
        priority={priority}
        quality={90}
      />
      {visibleCaption && (
        <figcaption
          className={
            typeof caption === 'string' ? styles.frameCaption : 'scene-caption'
          }
        >
          {visibleCaption}
        </figcaption>
      )}
      {children}
      <span className={styles.cardGlare} aria-hidden="true" />
    </figure>
  );
}
