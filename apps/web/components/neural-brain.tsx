'use client';

import { useEffect, useRef } from 'react';

import { useMotionAllowed } from '../lib/calm-mode';
import { observeScene } from '../lib/visible-scene';
import type { MindScene } from './mind-scene';

/** The neuron model is decorative and only plays while its canvas is visible. */
export function NeuralBrain({ className }: { className?: string | undefined }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const allowMotion = useMotionAllowed();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (
      !allowMotion ||
      !canvas ||
      window.matchMedia('(max-width: 760px), (pointer: coarse)').matches
    )
      return;

    let scene: MindScene | null = null;
    const onPointer = (event: PointerEvent) => {
      if (!scene || event.pointerType === 'touch') return;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      scene.setPointer(
        ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
        ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
      );
    };
    const resetPointer = () => scene?.setPointer(0, 0);
    const dispose = observeScene(canvas, async () => {
      const { createMindScene } = await import('./mind-scene');
      return () => {
        scene = createMindScene(canvas, {
          mobile: window.matchMedia('(max-width: 760px)').matches,
          compact: true,
        });
        if (scene) {
          scene.setProgress(0.9);
          canvas.dataset.live = 'true';
        }
        return scene;
      };
    });
    let disposed = false;
    const release = () => {
      if (disposed) return;
      disposed = true;
      dispose();
      scene = null;
      delete canvas.dataset.live;
    };

    canvas.addEventListener('pointermove', onPointer, { passive: true });
    canvas.addEventListener('pointerleave', resetPointer);
    canvas.addEventListener('webglcontextlost', release);

    return () => {
      canvas.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('pointerleave', resetPointer);
      canvas.removeEventListener('webglcontextlost', release);
      release();
    };
  }, [allowMotion]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
