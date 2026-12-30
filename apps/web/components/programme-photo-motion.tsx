'use client';

import { useEffect } from 'react';
import { useMotionAllowed } from '../lib/calm-mode';
import { photoEntrance } from '../lib/photo-entrance';

/** Course details have their own bounded, one-shot reveals instead of GSAP's
 * global scroll choreography. Photos remain visible when JS or motion is off. */
export function ProgrammePhotoMotion({ slug }: { slug: string }) {
  const allowMotion = useMotionAllowed();
  useEffect(() => {
    if (!allowMotion || !('IntersectionObserver' in window)) return;
    const main = document.querySelector<HTMLElement>(
      'main[data-programme-theme]',
    );
    if (!main) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-photo-revealed', '');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.18 },
    );
    const photos = main.querySelectorAll<HTMLElement>(
      '[data-programme-photo-reveal], [aria-labelledby="child-psychology-gallery"] figure',
    );
    let imageIndex = 0;
    photos.forEach((photo) => {
      if (
        photo.querySelector(':scope > img') &&
        !photo.closest('[data-programme-detail-region=hero], [data-act-cover]')
      ) {
        photo.setAttribute(
          'data-photo-entrance',
          photoEntrance(imageIndex++, slug),
        );
      }
      observer.observe(photo);
    });
    return () => {
      observer.disconnect();
      photos.forEach((photo) => {
        photo.removeAttribute('data-photo-entrance');
        photo.removeAttribute('data-photo-revealed');
      });
    };
  }, [allowMotion, slug]);

  return null;
}
