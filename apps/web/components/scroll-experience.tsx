'use client';

import { useMotionAllowed } from '../lib/calm-mode';
import { photoEntrance } from '../lib/photo-entrance';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    /** Shared with other effects (marquee velocity, constellation). */
    __luminolLenis?: Lenis;
  }
}

/**
 * Scroll choreography declared with data attributes, so pages stay server
 * components:
 * - [data-depth]        element drifts at a scroll speed (e.g. "0.15")
 * - [data-flip-in]      3D card swing into place as it enters
 * - [data-stagger]      children enter one after another in 3D
 * - [data-hero-exit]    hero copy dissolves upward while leaving
 *
 * Everything lives inside gsap.matchMedia, so a reduced-motion preference
 * reverts every split, inline style and trigger automatically.
 */
export function ScrollExperience() {
  const pathname = usePathname();

  // Smooth scrolling for wheel and trackpad only; touch keeps native physics.
  const allowMotion = useMotionAllowed();
  const quietPage =
    /^\/(?:ar|fr|en)?\/?$/.test(pathname) || /\/contact\/?$/.test(pathname);
  useEffect(() => {
    if (!allowMotion || quietPage) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;

    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.95,
      anchors: { offset: -96 },
      autoRaf: false,
    });
    window.__luminolLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete window.__luminolLenis;
    };
  }, [allowMotion, quietPage]);

  useEffect(() => {
    if (!allowMotion || quietPage) return;
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const rtl = document.documentElement.dir === 'rtl';

      // Independent, varied one-shot entrances for ordinary editorial photos.
      // Declared bands, tilt cards, explicit no-reveal media and diagrams retain
      // their existing choreography. Only the image moves, not its caption,
      // link, focus ring or frame. Keep the image readable during the entrance.
      const ordinaryPhotos: HTMLElement[] = [];
      const finePointer = window.matchMedia(
        '(hover: hover) and (pointer: fine)',
      ).matches;
      for (const figure of document.querySelectorAll<HTMLElement>(
        'main figure:not([data-tilt]):not([data-no-reveal]):not([data-diagram])',
      )) {
        if (figure.closest('#top, [data-flip-in], dialog, [data-band-reveal]'))
          continue;
        const image = figure.querySelector<HTMLElement>('img');
        if (!image) continue;
        const style = photoEntrance(ordinaryPhotos.length, pathname);
        ordinaryPhotos.push(figure);
        figure.dataset.photoEntrance = style;
        const from = {
          aperture: { clipPath: 'inset(5% 7% 5% 7% round 8px)', opacity: 0.9 },
          lift: { y: 12, opacity: 0.86 },
          depth: {
            scale: 1.055,
            rotateY: finePointer ? (rtl ? 5 : -5) : 0,
            transformPerspective: 1000,
            opacity: 0.9,
          },
          glide: { x: rtl ? 12 : -12, opacity: 0.88 },
        }[style];
        gsap.fromTo(image, from, {
          x: 0,
          y: 0,
          rotateY: 0,
          scale: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.85,
          ease: 'power2.out',
          clearProps: 'transform,clipPath,opacity',
          scrollTrigger: { trigger: figure, start: 'top 88%', once: true },
        });
      }

      // Portal bands open from a glowing circle; curtain bands part outward.
      for (const band of document.querySelectorAll<HTMLElement>(
        '[data-band-reveal="portal"]',
      )) {
        gsap.fromTo(
          band,
          { clipPath: 'circle(14% at 50% 50%)' },
          {
            clipPath: 'circle(78% at 50% 50%)',
            ease: 'none',
            scrollTrigger: {
              trigger: band,
              start: 'top 85%',
              end: 'center 45%',
              scrub: 0.6,
            },
          },
        );
      }
      for (const band of document.querySelectorAll<HTMLElement>(
        '[data-band-reveal="curtain"]',
      )) {
        gsap.fromTo(
          band,
          { clipPath: 'inset(0% 46% 0% 46% round 2rem)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 2rem)',
            ease: 'none',
            scrollTrigger: {
              trigger: band,
              start: 'top 88%',
              end: 'center 50%',
              scrub: 0.6,
            },
          },
        );
      }

      // Cinematic bands: the camera slowly pushes in while scrolling past.
      for (const layer of document.querySelectorAll<HTMLElement>(
        '[data-zoom]',
      )) {
        gsap.fromTo(
          layer,
          { scale: 1.22, yPercent: -6 },
          {
            scale: 1,
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: layer.parentElement ?? layer,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      }

      // Lists of cards across every page enter one after another.
      for (const list of document.querySelectorAll<HTMLElement>(
        'main ul, main ol',
      )) {
        const items = Array.from(list.children) as HTMLElement[];
        if (items.length < 2 || items.length > 14) continue;
        if (list.closest('[data-stagger], #top, [data-no-split], nav, dialog'))
          continue;
        if (
          list.querySelector('[data-reveal]') ||
          list.hasAttribute('data-reveal')
        )
          continue;
        if (list.closest('[aria-labelledby="constellation-title"]')) continue;
        gsap.from(items, {
          y: 36,
          opacity: 0,
          duration: 0.9,
          ease: 'expo.out',
          stagger: 0.07,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: list, start: 'top 88%', once: true },
        });
      }

      for (const element of document.querySelectorAll<HTMLElement>(
        '[data-depth]',
      )) {
        const speed = Number(element.dataset.depth) || 0.12;
        gsap.fromTo(
          element,
          { yPercent: speed * 100 },
          {
            yPercent: -speed * 100,
            ease: 'none',
            scrollTrigger: {
              trigger: element,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      }

      for (const card of document.querySelectorAll<HTMLElement>(
        '[data-flip-in]',
      )) {
        const fromEnd = card.dataset.flipIn === 'end';
        const swing = (fromEnd ? -1 : 1) * (rtl ? -1 : 1) * 24;
        gsap.fromTo(
          card,
          {
            rotateY: swing,
            rotateX: 14,
            z: -260,
            opacity: 0,
            transformPerspective: 1300,
          },
          {
            rotateY: 0,
            rotateX: 0,
            z: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 38%',
              scrub: 0.8,
            },
          },
        );
      }

      for (const group of document.querySelectorAll<HTMLElement>(
        '[data-stagger]',
      )) {
        gsap.from(group.children, {
          y: 70,
          rotateX: -35,
          opacity: 0,
          transformPerspective: 900,
          transformOrigin: '50% 0%',
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.12,
          scrollTrigger: { trigger: group, start: 'top 82%', once: true },
        });
      }

      for (const element of document.querySelectorAll<HTMLElement>(
        '[data-hero-exit]',
      )) {
        gsap.to(element, {
          yPercent: -18,
          opacity: 0,
          filter: 'blur(10px)',
          ease: 'none',
          scrollTrigger: {
            trigger: element.closest('section') ?? element,
            start: 'top top',
            end: 'bottom 35%',
            scrub: true,
          },
        });
      }

      // Fonts and images change layout after hydration; measure again.
      const refresh = () => ScrollTrigger.refresh();
      void document.fonts?.ready.then(refresh);
      window.addEventListener('load', refresh, { once: true });
      return () => {
        window.removeEventListener('load', refresh);
        ordinaryPhotos.forEach((figure) =>
          figure.removeAttribute('data-photo-entrance'),
        );
      };
    });

    return () => mm.revert();
  }, [pathname, allowMotion, quietPage]);

  // PageNavigation handles the native scroll position. Release Lenis on
  // arrival without repeatedly pulling a visitor back up during font loading.
  useEffect(() => {
    window.__luminolLenis?.start();
  }, [pathname]);

  return null;
}
