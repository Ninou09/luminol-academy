'use client';

import { useMotionAllowed } from '../lib/calm-mode';
import { useEffect, useRef } from 'react';
import styles from './luminous-cursor.module.css';

const nativeControls =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-native-cursor]';
const maxEffects = 8;

/**
 * Compass is the approved browser-managed cursor (never cursor: none).
 * Only a fine mouse gets the short gold motion/click accents. No frame loop
 * or pointer-following element survives while the pointer is stationary.
 */
export function LuminousCursor() {
  const layerRef = useRef<HTMLDivElement>(null);
  const allowMotion = useMotionAllowed();
  useEffect(() => {
    const layer = layerRef.current;
    if (!allowMotion || !layer) return;
    const root = document.documentElement;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const effects = new Map<HTMLElement, number>();
    let lastTrail = -Infinity;
    let lastX = -100;
    let lastY = -100;

    function remove(element: HTMLElement) {
      const timer = effects.get(element);
      if (timer !== undefined) window.clearTimeout(timer);
      effects.delete(element);
      element.remove();
    }

    function clearEffects() {
      for (const element of effects.keys()) remove(element);
      lastTrail = -Infinity;
    }

    function leave() {
      clearEffects();
      delete root.dataset.cursor;
    }

    function spawn(kind: 'trail' | 'spark', x: number, y: number) {
      if (!layer) return;
      if (effects.size >= maxEffects) {
        const oldest = effects.keys().next().value;
        if (oldest) remove(oldest);
      }
      const element = document.createElement('span');
      element.dataset.cursorEffect = kind;
      const className = styles[kind];
      if (!className) return;
      element.className = className;
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      if (kind === 'spark') element.textContent = '✦';
      element.addEventListener('animationend', () => remove(element), {
        once: true,
      });
      layer.append(element);
      // A fallback removes the effect even when the animation is interrupted.
      effects.set(
        element,
        window.setTimeout(() => remove(element), 460),
      );
    }

    function isMouse(event: PointerEvent) {
      return fine.matches && event.pointerType === 'mouse';
    }

    function inNativeControl(event: PointerEvent) {
      return (
        event.target instanceof Element && event.target.closest(nativeControls)
      );
    }

    function onMove(event: PointerEvent) {
      if (!isMouse(event)) {
        leave();
        return;
      }
      if (root.dataset.cursor !== 'on') root.dataset.cursor = 'on';
      if (inNativeControl(event)) {
        clearEffects();
        return;
      }
      const now = performance.now();
      if (
        now - lastTrail >= 85 &&
        Math.hypot(event.clientX - lastX, event.clientY - lastY) > 20
      ) {
        spawn('trail', event.clientX + 8, event.clientY + 10);
        lastTrail = now;
        lastX = event.clientX;
        lastY = event.clientY;
      }
    }

    function onDown(event: PointerEvent) {
      if (
        !isMouse(event) ||
        event.button !== 0 ||
        root.dataset.cursor !== 'on' ||
        inNativeControl(event)
      )
        return;
      spawn('spark', event.clientX - 9, event.clientY - 9);
    }

    function onPointerChange() {
      if (!fine.matches) leave();
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', leave);
    window.addEventListener('pointercancel', leave);
    document.addEventListener('pointerleave', leave);
    fine.addEventListener('change', onPointerChange);
    return () => {
      leave();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', leave);
      window.removeEventListener('pointercancel', leave);
      document.removeEventListener('pointerleave', leave);
      fine.removeEventListener('change', onPointerChange);
    };
  }, [allowMotion]);

  return (
    <div
      ref={layerRef}
      className={styles.effectLayer}
      data-cursor-effects
      aria-hidden="true"
    />
  );
}
