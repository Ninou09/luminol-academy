'use client';

import Image from 'next/image';
import { useEffect, useRef, useSyncExternalStore } from 'react';

import { psychologyArtwork } from '../lib/academy-media';
import { useMotionAllowed } from '../lib/calm-mode';
import { observeScene } from '../lib/visible-scene';
import type { NeuronTreeScene } from './neuron-tree-scene';
import styles from './mind-section.module.css';

const desktopQuery =
  '(min-width: 801px) and (hover: hover) and (pointer: fine)';
const permitsScene = () => window.matchMedia(desktopQuery).matches;
const staticScene = () => false;
function subscribeToDesktop(update: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}

export function BrainVisual({
  className,
  sizes,
  selection,
  children,
}: {
  className: string;
  sizes: string;
  selection: number;
  children?: React.ReactNode;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<NeuronTreeScene | null>(null);
  const selectionRef = useRef(selection);
  const desktop = useSyncExternalStore(
    subscribeToDesktop,
    permitsScene,
    staticScene,
  );
  const allowMotion = useMotionAllowed();
  useEffect(() => {
    selectionRef.current = selection;
    sceneRef.current?.select(selection);
  }, [selection]);
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!allowMotion || !desktop || !section || !canvas) return;

    const steer = (event: PointerEvent) => {
      const scene = sceneRef.current;
      if (!scene || event.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      scene.setPointer(
        2 * ((event.clientX - rect.left) / rect.width) - 1,
        2 * ((event.clientY - rect.top) / rect.height) - 1,
      );
    };
    const reset = () => sceneRef.current?.setPointer(0, 0);
    canvas.addEventListener('pointermove', steer);
    canvas.addEventListener('pointerleave', reset);
    const lostContext = () => {
      sceneRef.current?.stop();
      delete section.dataset.scene;
      delete section.dataset.treePainted;
    };
    canvas.addEventListener('webglcontextlost', lostContext);
    const dispose = observeScene(section, async () => {
      const { createNeuronTreeScene } = await import('./neuron-tree-scene');
      return () => {
        const scene = createNeuronTreeScene(canvas, () => {
          section.dataset.treePainted = 'true';
        });
        sceneRef.current = scene;
        scene?.select(selectionRef.current);
        return scene;
      };
    });
    return () => {
      canvas.removeEventListener('pointermove', steer);
      canvas.removeEventListener('pointerleave', reset);
      canvas.removeEventListener('webglcontextlost', lostContext);
      dispose();
      delete section.dataset.treePainted;
      sceneRef.current = null;
    };
  }, [allowMotion, desktop]);

  return (
    <div
      ref={sectionRef}
      className={className}
      data-brain-visual
      data-branch={selection}
      data-media-source="luminol-neuron-tree-scene"
      data-media-license="Luminol Academy original 3D scene"
      data-media-crop="center-center"
    >
      <Image
        className={styles.fallback}
        data-tree-poster
        fill
        sizes={sizes}
        src={psychologyArtwork.neuronTree.src}
        alt=""
      />
      <canvas aria-hidden="true" ref={canvasRef} className={styles.canvas} />
      {children}
    </div>
  );
}
