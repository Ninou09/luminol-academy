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
        const thread = home.querySelector<HTMLElement>('[data-journey-thread]');
        if (thread) {
          gsap.fromTo(
            thread,
            { '--journey-progress': 0 },
            {
              '--journey-progress': 1,
              ease: 'none',
              scrollTrigger: {
                trigger: home,
                start: 'top 50%',
                end: 'bottom 50%',
                scrub: true,
              },
            },
          );
        }
        for (const selector of [
          '[data-school-card] figure',
          '[data-gallery-staggered] figure',
          '[data-home-film]',
          '#home-founder figure',
        ]) {
          const photos = home.querySelectorAll<HTMLElement>(selector);
          photos.forEach((photo, index) => {
            const surface = photo.querySelector<HTMLElement>('img') ?? photo;
            gsap.fromTo(
              surface,
              { y: 8, clipPath: 'inset(0 0 9% 0)', opacity: 0.72 },
              {
                y: 0,
                clipPath: 'inset(0 0 0% 0)',
                opacity: 1,
                duration: 1.65,
                delay: Math.min(index, 3) * 0.13,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: photo,
                  start: 'top 90%',
                  toggleActions: 'play none none none',
                  once: true,
                },
                clearProps: 'transform,opacity,clipPath',
              },
            );
          });
        }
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
