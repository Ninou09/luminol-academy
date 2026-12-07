'use client';

import type { Locale } from '@luminol/localization';
import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';

import {
  academyReviewImageWidth,
  academyReviews,
} from '../lib/academy-reviews';
import { useMotionAllowed } from '../lib/calm-mode';
import styles from './academy-review-carousel.module.css';

const copy = {
  en: {
    title: 'What learners say',
    source: 'Learner feedback shared on Facebook',
    original: 'Open the original Arabic screenshot',
    intro: 'Read the translated excerpts alongside the original comments.',
    previous: 'Previous review',
    next: 'Next review',
  },
  fr: {
    title: 'La parole aux participants',
    source: 'Retour de formation publié sur Facebook',
    original: 'Ouvrir la capture originale en arabe',
    intro: 'Lisez les extraits traduits à côté des commentaires originaux.',
    previous: 'Avis précédent',
    next: 'Avis suivant',
  },
  ar: {
    title: 'آراء المشاركين',
    source: 'تعليق من المشاركين منشور على فيسبوك',
    original: 'افتح الصورة الأصلية للتعليق',
    intro: 'اقرأ تعليقات المشاركين إلى جانب لقطات الشاشة الأصلية.',
    previous: 'الرأي السابق',
    next: 'الرأي التالي',
  },
} as const;

export function AcademyReviewCarousel({ locale }: { locale: Locale }) {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const attachRail = useCallback((element: HTMLDivElement | null) => {
    rail.current = element;
    setReady(element !== null);
  }, []);
  const motion = useMotionAllowed();
  const text = copy[locale];
  const rtl = locale === 'ar';
  const formatter = new Intl.NumberFormat(locale);

  function move(index: number) {
    const railElement = rail.current;
    if (!railElement) return;
    // Calculate relative geometry so both physical scroll directions work.
    const slide = railElement.children[index];
    if (!slide) return;
    const frame = railElement.getBoundingClientRect();
    const target = slide.getBoundingClientRect();
    railElement.scrollBy({
      left: rtl ? target.right - frame.right : target.left - frame.left,
      behavior: motion ? 'smooth' : 'instant',
    });
  }

  return (
    <section
      className={styles.section}
      aria-labelledby="academy-reviews-title"
      data-academy-reviews
      data-no-split
    >
      <div className={styles.header}>
        <div>
          <h2 id="academy-reviews-title">{text.title}</h2>
          <p>{text.intro}</p>
        </div>
        <div className={styles.controls}>
          <button
            type="button"
            aria-label={text.previous}
            aria-controls="academy-review-slides"
            disabled={!ready || active === 0}
            onClick={() => move(active - 1)}
          >
            {rtl ? '→' : '←'}
          </button>
          <span aria-live="polite" dir="ltr">
            {formatter.format(active + 1)} /{' '}
            {formatter.format(academyReviews.length)}
          </span>
          <button
            type="button"
            aria-label={text.next}
            aria-controls="academy-review-slides"
            disabled={!ready || active === academyReviews.length - 1}
            onClick={() => move(active + 1)}
          >
            {rtl ? '←' : '→'}
          </button>
        </div>
      </div>
      <div
        ref={attachRail}
        id="academy-review-slides"
        className={styles.rail}
        role="region"
        aria-labelledby="academy-reviews-title"
        tabIndex={0}
        onScroll={(event) => {
          const element = event.currentTarget;
          setActive(
            Math.min(
              academyReviews.length - 1,
              Math.round(Math.abs(element.scrollLeft) / element.clientWidth),
            ),
          );
        }}
      >
        {academyReviews.map((review, index) => (
          <figure
            key={review.id}
            className={styles.review}
            data-active={index === active || undefined}
          >
            <figcaption>
              <blockquote>{review.quote[locale]}</blockquote>
              <p className={styles.attribution}>
                <strong>
                  <bdi>{review.author}</bdi>
                </strong>
                <span>{text.source}</span>
              </p>
            </figcaption>
            <a
              className={styles.original}
              href={`/media/academy-archive/review-${review.id}.webp`}
              aria-label={`${text.original} (${review.author})`}
              target="_blank"
              rel="noopener"
            >
              <Image
                src={`/media/academy-archive/review-${review.id}.webp`}
                width={academyReviewImageWidth}
                height={review.height}
                alt={review.quote.ar}
                unoptimized
                lang="ar"
                data-media-source={`Luminol Academy / Downloads.rar / Facebook screenshot ending ${review.file}`}
                data-media-crop="author-and-comment"
              />
            </a>
          </figure>
        ))}
      </div>
    </section>
  );
}
