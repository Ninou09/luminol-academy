'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Image from 'next/image';

import { useMotionAllowed } from '../lib/calm-mode';
import { observeScene } from '../lib/visible-scene';
import type { createAcademySculpture } from './academy-sculpture-scene';

gsap.registerPlugin(ScrollTrigger);

type Sculpture = NonNullable<ReturnType<typeof createAcademySculpture>>;

export function AcademyLightFlow({
  rtl,
  className,
}: {
  rtl: boolean;
  className: string;
}) {
  const visual = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const enabled = useMotionAllowed();

  useEffect(() => {
    const host = visual.current;
    const surface = canvas.current;
    const home = host?.closest('main');
    const hero = host?.closest('section');
    if (!host || !surface || !home || !hero || !enabled) return;
    const compact = window.matchMedia(
      '(pointer: coarse), (max-width: 720px)',
    ).matches;
    let scene: Sculpture | null = null;
    let progress = 0;
    let dispose: (() => void) | undefined;
    let context: gsap.Context | undefined;

    function pointer(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const rect = host!.getBoundingClientRect();
      scene?.setPointer(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        ((event.clientY - rect.top) / rect.height) * 2 - 1,
      );
    }
    const reset = () => scene?.setPointer(0, 0);
    if (!compact) {
      host.addEventListener('pointermove', pointer);
      host.addEventListener('pointerleave', reset);
      dispose = observeScene(host, async () => {
        try {
          const { createAcademySculpture } =
            await import('./academy-sculpture-scene');
          return () => {
            scene = createAcademySculpture(surface, rtl);
            if (scene) scene.setProgress(progress);
            else context?.revert();
            return scene;
          };
        } catch {
          return () => {
            context?.revert();
            return null;
          };
        }
      });
    }

    context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        onUpdate(self) {
          progress = self.progress;
          scene?.setProgress(progress);
        },
      });
      const sections = home.querySelectorAll<HTMLElement>(
        '[data-light-flow], [data-programme-spotlight], [data-home-events]',
      );
      for (const section of sections) {
        gsap.fromTo(
          section,
          { '--flow': 0 },
          {
            '--flow': 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 94%',
              end: 'center 44%',
              scrub: true,
            },
          },
        );
      }
    }, home);

    return () => {
      dispose?.();
      context?.revert();
      host.removeEventListener('pointermove', pointer);
      host.removeEventListener('pointerleave', reset);
    };
  }, [enabled, rtl]);

  return (
    <div
      className={className}
      ref={visual}
      data-academy-sculpture
      data-media-source="luminol-procedural-sculpture"
      data-media-crop="contain-center"
      aria-hidden="true"
    >
      <Image
        src="/media/brand/academy-sculpture.webp"
        alt=""
        fill
        sizes="(max-width: 760px) 94vw, 55vw"
        preload
      />
      <canvas ref={canvas} />
    </div>
  );
}
