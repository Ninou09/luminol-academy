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
  if (variant === 'header') {
    return (
      <span
        className={`${styles.logo} ${styles.headerLogo} ${className}`}
        data-academy-logo
      >
        <svg
          className={styles.headerMark}
          viewBox="0 0 440 490"
          aria-hidden="true"
          focusable="false"
          data-media-source="user-upload:1000077217.jpg"
          data-media-crop="vector-reconstruction"
        >
          <path
            fill="#0b435e"
            d="M220 8 425 124 339 179V121C266 73 175 73 104 121L100 175 15 124Z"
          />
          <path
            fill="#0b435e"
            d="M113 124C176 83 263 83 328 124V222C253 194 185 194 113 223Z"
          />
          <circle fill="#0b435e" cx="221" cy="259.5" r="34.5" />
          <path
            fill="#1b96cf"
            d="M14 145 35 159V349L184 439C201 416 198 391 183 371C215 394 224 439 210 478L14 365Z"
          />
          <path
            fill="#1b96cf"
            d="M425 145 405 159V349L268 427 257 461 425 365Z"
          />
          <path
            fill="#1b96cf"
            d="M119 247C146 280 176 305 219 339C259 370 272 402 257 438C252 450 246 461 234 475C249 420 221 389 193 365C146 330 111 307 119 247Z"
          />
          <path
            fill="#1b96cf"
            d="M321 248C311 303 288 330 250 351L234 335C273 310 304 280 321 248Z"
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
