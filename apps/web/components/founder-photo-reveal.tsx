'use client';

import { useEffect } from 'react';
import { useMotionAllowed } from '../lib/calm-mode';

/** Only animate a photo once, when it enters the viewport. The source image
 * stays readable in browsers without observers and when motion is disabled. */
export function FounderPhotoReveal() {
  const motion = useMotionAllowed();
  useEffect(() => {
    const photos = document.querySelectorAll<HTMLElement>(
      '[data-edition="about-founder"] [data-founder-photo-reveal]',
    );
    if (!motion || !('IntersectionObserver' in window)) {
      for (const photo of photos) delete photo.dataset.founderPhotoState;
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const photo = entry.target as HTMLElement;
          photo.dataset.founderPhotoState = 'arrived';
          observer.unobserve(photo);
        }
      },
      { threshold: 0.18 },
    );
    for (const photo of photos) observer.observe(photo);
    return () => observer.disconnect();
  }, [motion]);

  return null;
}
