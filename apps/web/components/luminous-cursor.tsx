'use client';

import { useMotionAllowed } from '../lib/calm-mode';

import { useEffect, useRef } from 'react';

import styles from './luminous-cursor.module.css';

const interactive =
  'a, button, [role="button"], input, textarea, select, label, [data-tilt]';

/**
 * A soft luminous aura that trails the native pointer (which stays visible).
 * It swells over interactive elements and is skipped on touch and for
 * reduced motion.
 */
export function LuminousCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const allowMotion = useMotionAllowed();
  useEffect(() => {
    if (!allowMotion) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const target = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100 };
    let frame = 0;
    let lastPaint = 0;
    let visible = false;

    const paint = (now: number) => {
      frame = 0;
      if (!visible || !fine.matches) return;
      const elapsed = Math.max(1, now - lastPaint);
      lastPaint = now;
      const follow = 1 - Math.pow(0.84, elapsed / (1000 / 60));
      ringPos.x += (target.x - ringPos.x) * follow;
      ringPos.y += (target.y - ringPos.y) * follow;
      const settled =
        Math.abs(target.x - ringPos.x) < 0.35 &&
        Math.abs(target.y - ringPos.y) < 0.35;
      if (settled) {
        ringPos.x = target.x;
        ringPos.y = target.y;
      }
      dot.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      // Do not keep a frame loop running when the pointer is stationary.
      if (!settled) frame = requestAnimationFrame(paint);
    };
    const schedule = () => {
      if (!frame) {
        lastPaint = performance.now();
        frame = requestAnimationFrame(paint);
      }
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !fine.matches) return;
      target.x = event.clientX;
      target.y = event.clientY;
      if (!visible) {
        visible = true;
        ringPos.x = target.x;
        ringPos.y = target.y;
        document.documentElement.dataset.cursor = 'on';
      }
      const hovered = (event.target as Element | null)?.closest(interactive);
      ring.dataset.hover = hovered ? 'true' : 'false';
      schedule();
    };
    const onLeave = () => {
      visible = false;
      cancelAnimationFrame(frame);
      frame = 0;
      lastPaint = 0;
      ring.dataset.press = 'false';
      delete document.documentElement.dataset.cursor;
    };
    const onDown = (event: PointerEvent) => {
      if (visible && fine.matches && event.pointerType === 'mouse')
        ring.dataset.press = 'true';
    };
    const onUp = () => (ring.dataset.press = 'false');
    const onPointerChange = () => {
      if (!fine.matches) onLeave();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    fine.addEventListener('change', onPointerChange);

    return () => {
      onLeave();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      fine.removeEventListener('change', onPointerChange);
    };
  }, [allowMotion]);

  return (
    <>
      <div
        ref={ringRef}
        className={styles.ring}
        aria-hidden="true"
        data-cursor-ring
      />
      <div ref={dotRef} className={styles.dot} aria-hidden="true" />
    </>
  );
}
