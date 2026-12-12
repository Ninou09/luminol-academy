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
        const direction = getComputedStyle(home).direction === 'rtl' ? -1 : 1;
        const schoolCards =
          schools.querySelectorAll<HTMLElement>('[data-school-card]');
        const archiveCards = home.querySelectorAll<HTMLElement>(
          '[data-gallery-staggered] figure',
        );
        schoolCards.forEach((card, index) => {
          gsap.fromTo(
            card,
            {
              '--school-arrival-x': `${direction * (index - 1) * 3.75}rem`,
              '--school-arrival-y': `${1.4 + index * 0.35}rem`,
              '--school-arrival-opacity': 0.62,
            },
            {
              '--school-arrival-x': '0rem',
              '--school-arrival-y': '0rem',
              '--school-arrival-opacity': 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 97%',
                end: 'top 65%',
                scrub: 0.28,
              },
            },
          );
        });
        archiveCards.forEach((card, index) => {
          gsap.fromTo(
            card,
            {
              '--gallery-arrival-x': `${direction * (index % 2 === 0 ? -4.25 : 4.25)}rem`,
              '--gallery-arrival-y': index % 2 === 0 ? '-2rem' : '2rem',
              '--gallery-arrival-opacity': 0.58,
            },
            {
              '--gallery-arrival-x': '0rem',
              '--gallery-arrival-y': '0rem',
              '--gallery-arrival-opacity': 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 99%',
                end: 'top 68%',
                scrub: 0.28,
              },
            },
          );
        });
        home
          .querySelectorAll<HTMLElement>('[data-home-media-arrival]')
          .forEach((media) => {
            const film = media.dataset.homeMediaArrival === 'film';
            gsap.fromTo(
              media,
              {
                '--media-arrival-x': `${direction * (film ? 3.75 : -4.5)}rem`,
                '--media-arrival-y': film ? '2rem' : '-1.5rem',
                '--media-arrival-opacity': 0.62,
              },
              {
                '--media-arrival-x': '0rem',
                '--media-arrival-y': '0rem',
                '--media-arrival-opacity': 1,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: media.parentElement,
                  start: 'top 97%',
                  end: 'top 64%',
                  scrub: 0.3,
                },
              },
            );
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
