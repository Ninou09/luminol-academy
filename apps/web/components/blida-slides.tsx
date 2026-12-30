'use client';
import { getImageProps } from 'next/image';
import type { Locale } from '@luminol/localization';
import { useEffect, useRef, useState } from 'react';
import { homePhotos } from '../lib/home-photos';
import { photoCreditCaption } from '../lib/people-photos';
import { useMotionAllowed } from '../lib/calm-mode';
import { PhotoBand } from './live-photo';
import styles from '../app/home.module.css';

const scenes = [
  homePhotos.seminar,
  homePhotos.workshopTable,
  homePhotos.classroom,
] as const;

export function BlidaSlides({ locale }: { locale: Locale }) {
  const [slide, show] = useState(0);
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const motion = useMotionAllowed();
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(!!entry?.isIntersecting),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!motion || !visible || focused) return;
    const next = (slide + 1) % scenes.length;
    const scene = scenes[next]!;
    const image = new Image();
    const { props } = getImageProps({
      src: scene.src,
      width: scene.width,
      height: scene.height,
      sizes: '100vw',
      alt: '',
    });
    image.fetchPriority = 'low';
    image.sizes = '100vw';
    image.srcset = props.srcSet ?? '';
    image.src = props.src;
    let cancelled = false;
    const timer = setTimeout(() => {
      image
        .decode()
        .then(() => {
          if (!cancelled) show(next);
        })
        .catch(() => {});
    }, 9500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slide, visible, motion, focused]);
  const photo = scenes[slide] ?? scenes[0];
  const caption = photoCreditCaption(photo, locale);
  return (
    <div ref={ref} className={styles.slides} data-slide={slide}>
      <PhotoBand
        key={photo.src}
        photo={photo}
        locale={locale}
        reveal="editorial"
        className={styles.heroBand}
        sizes="100vw"
        priority={slide === 0}
      />
      <svg
        className={styles.blossom}
        aria-hidden="true"
        viewBox="-110 -110 220 220"
        fill="none"
        stroke="currentColor"
      >
        <circle r="104" strokeDasharray="1 5" />
        <circle r="88" opacity=".65" />
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 36})`}>
            {Array.from({ length: 5 }, (_, j) => (
              <path
                key={j}
                d={`M0 -7 C${32 - j * 5} -40 ${24 - j * 4} -72 0 -${88 - j * 4} C-${24 - j * 4} -72 -${32 - j * 5} -40 0 -7`}
                strokeWidth=".85"
                opacity={1 - j * 0.12}
              />
            ))}
            <circle cy="-94" r="2" fill="currentColor" />
          </g>
        ))}
        <circle r="6" fill="currentColor" />
      </svg>
      <div
        role="group"
        aria-label={
          { en: 'Banner photos', fr: 'Photos de couverture', ar: 'صور الغلاف' }[
            locale
          ]
        }
        className={styles.frames}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {scenes.map((item, i) => (
          <button
            type="button"
            key={item.src}
            aria-pressed={i === slide}
            aria-label={`${String(i + 1).padStart(2, '0')} · ${item.alt[locale]}`}
            onClick={() => show(i)}
          >
            {String(i + 1).padStart(2, '0')}
          </button>
        ))}
      </div>
      {caption && (
        <span className={styles.heroCaption} data-hero-photo-credit>
          {caption}
        </span>
      )}
    </div>
  );
}
