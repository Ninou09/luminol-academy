'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect } from 'react';

import { useMotionAllowed } from '../lib/calm-mode';

gsap.registerPlugin(ScrollTrigger);

export function DocumentaryScroll() {
  const enabled = useMotionAllowed();
  useEffect(() => {
    const home = document.querySelector<HTMLElement>('[data-documentary-home]');
    const chapter = home?.querySelector('[data-home-chapter]');
    const hero = home?.querySelector('[data-home-hero]');
    const orbit = hero?.querySelector('[data-home-orbit]');
    const schools = home?.querySelector('#schools');
    const pathway = home?.querySelector('#next-chapter');
    if (!enabled || !home || !chapter || !hero || !schools) return;

    const orbitVisibility = new IntersectionObserver(([entry]) => {
      orbit?.toggleAttribute(
        'data-orbit-visible',
        entry?.isIntersecting ?? false,
      );
    });
    orbitVisibility.observe(hero);

    const motion = gsap.matchMedia();
    motion.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        const rtl = home.matches(':dir(rtl)') ? -1 : 1;
        const chapters = [
          { selector: '[data-school-card] figure', style: 'glide' },
          { selector: '[data-gallery-staggered] figure', style: 'aperture' },
          { selector: '[data-home-film]', style: 'lift' },
          { selector: '#home-founder figure', style: 'depth' },
        ] as const;
        const photos: HTMLElement[] = [];
        let previous: 'glide' | 'aperture' | 'lift' | 'depth' | undefined;
        const families = ['glide', 'aperture', 'lift', 'depth'] as const;
        const desktop = window.matchMedia(
          '(hover: hover) and (pointer: fine)',
        ).matches;
        // A combined selector returns the images in document/scroll order,
        // even when different kinds of editorial chapters are interleaved.
        const counters = new Map<string, number>();
        home
          .querySelectorAll<HTMLElement>(
            chapters.map((chapter) => chapter.selector).join(', '),
          )
          .forEach((photo) => {
            const chapter = chapters.find((item) =>
              photo.matches(item.selector),
            );
            if (!chapter) return;
            const index = counters.get(chapter.selector) ?? 0;
            counters.set(chapter.selector, index + 1);
            photos.push(photo);
            const preferred =
              families[
                (families.indexOf(chapter.style) + index) % families.length
              ]!;
            const style =
              preferred === previous
                ? families[(families.indexOf(preferred) + 1) % families.length]!
                : preferred;
            previous = style;
            photo.dataset.homePhotoEntrance = style;
            const visual = photo.querySelector<HTMLElement>('img') ?? photo;
            const side = (index % 2 === 0 ? 1 : -1) * rtl;
            const from = {
              glide: { x: side * 16, opacity: 0.85 },
              aperture: {
                clipPath: 'inset(4% 5% 4% 5% round 8px)',
                opacity: 0.9,
              },
              lift: { y: 14, opacity: 0.85 },
              depth: {
                scale: 0.975,
                rotateY: desktop ? 5 * side : 0,
                transformPerspective: 1000,
                opacity: 0.92,
              },
            }[style];
            gsap.fromTo(visual, from, {
              x: 0,
              y: 0,
              scale: 1,
              rotateY: 0,
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.95,
              delay: Math.min(index, 2) * 0.08,
              ease: 'power2.out',
              scrollTrigger: { trigger: photo, start: 'top 94%', once: true },
              clearProps: 'transform, opacity, clipPath',
            });
          });
        const trace = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: schools,
            start: 'top 96%',
            end: 'top 50%',
            scrub: true,
          },
        });
        trace
          .fromTo(
            schools,
            { '--threshold-offset': '1px' },
            {
              '--threshold-offset': '0px',
              duration: 1,
            },
            0,
          )
          .fromTo(
            schools,
            { '--threshold-glint': 0 },
            { '--threshold-glint': 1, duration: 0.13 },
            0.04,
          )
          .to(schools, { '--threshold-glint': 0, duration: 0.16 }, 0.84);
        return () =>
          photos.forEach((photo) =>
            photo.removeAttribute('data-home-photo-entrance'),
          );
      },
      home,
    );
    motion.add(
      '(min-width: 881px) and (hover: hover) and (pointer: fine)',
      () => {
        gsap.fromTo(
          hero,
          { '--photo-progress': 0 },
          {
            '--photo-progress': 1,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom 28%',
              scrub: true,
            },
          },
        );
        const thread = Array.from(
          home.querySelectorAll<HTMLElement>('[data-home-thread]'),
        );
        let threadFrame = 0;
        const updateThread = () => {
          threadFrame = 0;
          const eye = window.innerHeight * 0.57;
          const positions = thread.map((segment) =>
            segment.getBoundingClientRect(),
          );
          const current = positions.findIndex(
            ({ top, bottom }) => eye >= top && eye < bottom,
          );
          thread.forEach((segment, index) => {
            const position = positions[index];
            if (index === current && position) {
              segment.style.setProperty(
                '--thread-position',
                `${(100 * (eye - position.top)) / position.height}%`,
              );
            }
            segment.toggleAttribute('data-thread-active', index === current);
          });
        };
        const scheduleThread = () => {
          if (!threadFrame) threadFrame = requestAnimationFrame(updateThread);
        };
        window.addEventListener('scroll', scheduleThread, { passive: true });
        window.addEventListener('resize', scheduleThread);
        scheduleThread();
        if (pathway) {
          gsap.fromTo(
            pathway,
            { '--pathway-progress': 0 },
            {
              '--pathway-progress': 1,
              ease: 'none',
              scrollTrigger: {
                trigger: pathway,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          );
        }
        return () => {
          cancelAnimationFrame(threadFrame);
          window.removeEventListener('scroll', scheduleThread);
          window.removeEventListener('resize', scheduleThread);
          for (const segment of thread) {
            segment.removeAttribute('data-thread-active');
            segment.style.removeProperty('--thread-position');
          }
        };
      },
      home,
    );
    motion.add(
      '(min-width: 881px) and (hover: hover) and (pointer: fine)',
      () => {
        gsap.fromTo(
          chapter,
          { '--river-progress': 0 },
          {
            '--river-progress': 1,
            ease: 'none',
            scrollTrigger: {
              trigger: chapter,
              start: 'top top',
              endTrigger: schools,
              end: 'top 56%',
              scrub: true,
            },
          },
        );
        gsap.fromTo(
          schools,
          { '--schools-progress': 0 },
          {
            '--schools-progress': 1,
            ease: 'none',
            scrollTrigger: {
              trigger: schools,
              start: 'top 92%',
              end: 'top 45%',
              scrub: true,
            },
          },
        );
      },
      home,
    );

    const calendar = home.querySelector('[data-streamed-calendar]');
    const calendarObserver = new ResizeObserver(() =>
      ScrollTrigger.refresh(true),
    );
    if (calendar) calendarObserver.observe(calendar);

    return () => {
      orbitVisibility.disconnect();
      calendarObserver.disconnect();
      orbit?.removeAttribute('data-orbit-visible');
      motion.revert();
    };
  }, [enabled]);
  return null;
}
