import type { SchoolSlug } from '../lib/schools';
import { illustrativePhotoCredit } from '../lib/people-photos';
import Image from 'next/image';

import styles from './editorial-media.module.css';

export type EditorialMediaAsset = {
  src: string;
  alt: string;
  /** 'illustrative' marks commissioned photography. */
  source: 'sanity' | 'illustrative';
  credit?: { source: string; license: string };
};

type EditorialMediaProps = {
  school: SchoolSlug;
  asset?: EditorialMediaAsset | null | undefined;
  priority?: boolean | undefined;
  sizes?: string | undefined;
  className?: string | undefined;
};

const schoolClass: Record<SchoolSlug, string> = {
  psychology: styles.psychology ?? '',
  languages: styles.languages ?? '',
  training: styles.training ?? '',
};

function classes(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export function EditorialMedia({
  school,
  asset,
  priority = false,
  sizes = '(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw',
  className,
}: EditorialMediaProps) {
  return (
    <div
      className={classes(styles.frame, schoolClass[school], className)}
      data-media-source={
        asset?.credit?.source ?? asset?.source ?? 'governed-fallback'
      }
      data-media-license={
        asset?.source === 'illustrative'
          ? (asset.credit?.license ?? illustrativePhotoCredit.license)
          : undefined
      }
      data-media-crop={
        asset?.source === 'illustrative' ? 'center-center' : undefined
      }
    >
      {asset ? (
        <Image
          className={styles.image}
          src={asset.src}
          alt={asset.alt}
          width={1200}
          height={675}
          sizes={sizes}
          quality={90}
          priority={priority}
        />
      ) : null}
      {asset ? null : (
        <div className={styles.fallback} aria-hidden="true">
          <Image
            className={styles.image}
            src={`/media/brand/programme-${school}.webp`}
            data-photo-presentation=""
            alt=""
            width={1600}
            height={900}
            sizes={sizes}
            quality={90}
            priority={priority}
          />
          <span className={styles.tint} />
        </div>
      )}
    </div>
  );
}
