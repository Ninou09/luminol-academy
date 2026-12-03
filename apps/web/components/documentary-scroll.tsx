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
    const schools = home?.querySelector('#schools');
    if (!enabled || !home || !chapter || !hero || !schools) return;

    const motion = gsap.matchMedia();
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
      },
      home,
    );
    motion.add(
      '(min-width: 1px)',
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

    return () => motion.revert();
  }, [enabled]);
  return null;
}
