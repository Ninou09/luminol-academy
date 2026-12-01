'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';

import { psychologyArtwork, brandArtworkCredit } from '../lib/academy-media';
import { useMotionAllowed } from '../lib/calm-mode';
import { observeScene } from '../lib/visible-scene';
import type { MindScene } from './mind-scene';
import styles from './mind-section.module.css';

export function BrainVisual({
  className,
  sizes,
}: {
  className: string;
  sizes: string;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const allowMotion = useMotionAllowed();
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (
      !allowMotion ||
      !section ||
      !canvas ||
      window.matchMedia('(max-width: 760px) and (pointer: coarse)').matches
    )
      return;
    let scene: MindScene | null = null;
    const steer = (event: PointerEvent) => {
      if (!scene || event.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      scene.setPointer(
        2 * ((event.clientX - rect.left) / rect.width) - 1,
        2 * ((event.clientY - rect.top) / rect.height) - 1,
      );
    };
    const reset = () => scene?.setPointer(0, 0);
    canvas.addEventListener('pointermove', steer);
    canvas.addEventListener('pointerleave', reset);
    const dispose = observeScene(section, async () => {
      const { createMindScene } = await import('./mind-scene');
      return () => {
        scene = createMindScene(canvas, {
          compact: true,
          mobile: window.matchMedia('(max-width: 760px)').matches,
        });
        scene?.setProgress(1);
        return scene;
      };
    });
    return () => {
      canvas.removeEventListener('pointermove', steer);
      canvas.removeEventListener('pointerleave', reset);
      dispose();
    };
  }, [allowMotion]);

  return (
    <div
      ref={sectionRef}
      className={className}
      data-brain-visual
      data-media-source={brandArtworkCredit.source}
      data-media-license={brandArtworkCredit.license}
      data-media-crop="center-center"
      aria-hidden="true"
    >
      <Image
        className={styles.fallback}
        fill
        sizes={sizes}
        src={psychologyArtwork.neuronTree.src}
        alt=""
      />
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
