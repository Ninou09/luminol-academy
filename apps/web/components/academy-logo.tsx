import Image from 'next/image';

import styles from './academy-logo.module.css';

/** Preserve the supplied artwork; crop the surrounding phone UI with CSS. */
export function AcademyLogo({
  className = '',
  variant = 'standard',
}: {
  className?: string;
  variant?: 'standard' | 'header';
}) {
  // This variant is only rendered in the single site-header wordmark.
  const maskId = 'academy-header-original-blue-mask';
  if (variant === 'header') {
    return (
      <span
        className={`${styles.logo} ${styles.headerLogo} ${className}`}
        data-academy-logo
      >
        <svg
          className={styles.headerMark}
          viewBox="220 700 440 490"
          aria-hidden="true"
          focusable="false"
          data-media-source="user-upload:1000077217.jpg"
          data-media-crop="x220-y700-width440-height490"
        >
          <defs>
            {/* Keep the original blue pixels. Remove only the photograph's near-neutral white backing. */}
            <filter
              id={maskId}
              x="0"
              y="0"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 4 0 -0.07"
                result="blueMask"
              />
              <feComposite in="SourceGraphic" in2="blueMask" operator="in" />
            </filter>
          </defs>
          <image
            href="/media/luminol-logo-original.jpg"
            width="917"
            height="2048"
            filter={`url(#${maskId})`}
          />
        </svg>
        <span className={styles.name}>
          Luminol<span>Academy</span>
        </span>
      </span>
    );
  }
  return (
    <span className={`${styles.logo} ${className}`} data-academy-logo>
      <span
        className={styles.mark}
        data-media-source="user-upload:1000077217.jpg"
        data-media-crop="x220-y700-width440-height490"
      >
        <Image
          src="/media/luminol-logo-original.jpg"
          alt=""
          width={917}
          height={2048}
          sizes="110px"
          className={styles.original}
        />
      </span>
      <span className={styles.name}>
        Luminol<span>Academy</span>
      </span>
    </span>
  );
}
