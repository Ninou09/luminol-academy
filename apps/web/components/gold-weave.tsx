'use client';

import { useEffect, useRef } from 'react';
import { useMotionAllowed } from '../lib/calm-mode';

type Form =
  'river' | 'psychology' | 'languages' | 'training' | 'bloom' | 'folio' | 'arc';
const { sin, cos, PI } = Math;

// Cross-sections of a twisted ribbon, a ruled fan and a folded flower.
// Keep the third coordinate through rotation to vary perspective and light.
function strand(form: Form, t: number, u: number) {
  const a = t * PI,
    twist = 2.3 * a + u * 0.65;
  switch (form) {
    case 'training':
      return [
        t * 2 - 1,
        0.64 - 1.25 * Math.abs(sin(3 * a + u * 0.36)) * (0.45 + t * 0.5),
        u * 0.55,
      ] as const;
    case 'folio':
      return [
        t * 2 - 1,
        0.35 - Math.abs(sin(2 * a)) * (0.65 + 0.32 * u) + 0.12 * u,
        u * cos(2 * a),
      ] as const;
    case 'arc':
      return [
        t * 2 - 1,
        0.54 - (1.14 + 0.27 * u) * sin(a),
        u * sin(a),
      ] as const;
    case 'psychology':
      return [
        cos(2 * a) * 0.86,
        sin(4 * a) * (0.48 + 0.23 * u),
        sin(2 * a + u * 0.7),
      ] as const;
    case 'bloom': {
      const r = 0.57 + 0.21 * cos(10 * a) + 0.14 * u;
      return [r * cos(2 * a), r * sin(2 * a), sin(10 * a + u)] as const;
    }
    case 'languages':
      return [
        t * 2 - 1,
        sin(6 * a + u * 1.6) * sin(a) * 0.67,
        u * cos(6 * a),
      ] as const;
    default:
      return [
        t * 2 - 1,
        0.33 * sin(2.6 * a - 0.7) + u * 0.46 * cos(twist) - 0.14,
        u * sin(twist),
      ] as const;
  }
}

export function GoldWeave({
  form,
  wide = false,
}: {
  form: Form;
  wide?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const motion = useMotionAllowed();
  useEffect(() => {
    const root = ref.current;
    const canvas = root?.querySelector('canvas');
    const ctx = canvas?.getContext('2d');
    if (!root || !canvas || !ctx) return;
    const count = wide ? 42 : 22;
    const lines = Array.from({ length: count }, (_, i) =>
      Array.from({ length: 97 }, (_, j) =>
        strand(form, j / 96, (i * 2) / (count - 1) - 1),
      ),
    );
    let frame = 0,
      visible = false,
      angle = 0,
      target = 0,
      pointer = 0;
    const paint = () => {
      frame = 0;
      angle += (target - angle) * 0.14;
      const w = canvas.width,
        h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const colors = getComputedStyle(root);
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      for (const [i, tone] of [
        'brass',
        'cream',
        'brass',
        'brass-light',
        'cream',
        'brass',
        'cream',
        'brass-light',
      ].entries())
        gradient.addColorStop(
          i / 7,
          colors.getPropertyValue('--color-editorial-' + tone).trim(),
        );
      ctx.strokeStyle = gradient;
      lines.forEach((line, i) => {
        ctx.beginPath();
        for (const [x, y, z] of line) {
          const depth = z * cos(angle) + y * sin(angle);
          const k = 1 / (1 - depth * 0.09);
          ctx.lineTo(
            w * (0.5 + x * k * (wide ? 0.56 : 0.45)),
            h * (0.5 + (y * cos(angle) - z * sin(angle)) * k * 0.46),
          );
        }
        ctx.globalAlpha =
          i % 7 === 0 ? 0.97 : 0.32 + 0.2 * cos(i * 0.35 + angle);
        ctx.lineWidth =
          ((i % 7 === 0 ? 1.15 : 0.65) * canvas.width) / root.clientWidth;
        ctx.stroke();
      });
      root.dataset.drawn = '';
      if (visible && Math.abs(angle - target) > 0.001) queue();
    };
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    const update = () => {
      if (!visible || !motion) return;
      const bounds = root.getBoundingClientRect();
      target =
        pointer + 0.52 * (0.5 - (bounds.top + bounds.height / 2) / innerHeight);
      queue();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && visible) {
        pointer = 0.38 * (e.clientX / innerWidth - 0.5);
        update();
      }
    };
    const resize = new ResizeObserver(() => {
      if (!root.clientWidth) return;
      const ratio = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(root.clientWidth * ratio);
      canvas.height = Math.round(root.clientHeight * ratio);
      queue();
    });
    resize.observe(root);
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      update();
    });
    observer.observe(root);
    if (motion) {
      window.addEventListener('pointermove', move);
      window.addEventListener('scroll', update, { passive: true });
    }
    return () => {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', update);
    };
  }, [form, motion, wide]);
  return (
    <span
      aria-hidden="true"
      ref={ref}
      className={wide ? 'gold-river' : 'gold-seal'}
      data-weave={form}
    >
      <canvas />
      <svg viewBox="0 0 300 60" fill="none" stroke="currentColor">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M0 30 Q75 ${-22 + i * 12} 150 30 T300 30`} />
        ))}
      </svg>
    </span>
  );
}
