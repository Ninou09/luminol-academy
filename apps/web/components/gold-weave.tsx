'use client';

import { useEffect, useId, useRef } from 'react';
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
  const gold = useId();
  const count = wide ? 29 : 17;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const paths = root.querySelectorAll('path');
    const steps = matchMedia('(max-width: 720px)').matches ? 48 : 96;
    const lines = Array.from({ length: count }, (_, i) =>
      Array.from({ length: steps + 1 }, (_, j) =>
        strand(form, j / steps, (i * 2) / (count - 1) - 1),
      ),
    );
    let frame = 0,
      visible = false,
      angle = 0,
      target = 0,
      pointer = 0,
      amplitude = 1;
    const paint = () => {
      frame = 0;
      angle += (target - angle) * 0.14;
      const c = cos(angle),
        s = sin(angle);
      lines.forEach((line, i) => {
        let d = 'M';
        for (const [x, y, z] of line) {
          const depth = z * c + y * s;
          const k = 1 / (1 - depth * 0.09);
          const px = 500 + x * k * (wide ? 560 : 450);
          const py = 150 + (y * c - z * s) * amplitude * k * 138;
          d += px.toFixed(1) + ' ' + py.toFixed(1) + ' ';
        }
        paths[i]?.setAttribute('d', d);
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
        if (form === 'languages')
          amplitude = 0.56 + (0.78 * e.clientX) / innerWidth;
        pointer = 0.38 * (e.clientX / innerWidth - 0.5);
        update();
      }
    };
    paint();
    if (!motion) return;
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      root.toggleAttribute('data-flowing', visible);
      update();
    });
    observer.observe(root);

    window.addEventListener('pointermove', move);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      root.removeAttribute('data-flowing');
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', update);
    };
  }, [form, motion, wide, count]);
  return (
    <span
      aria-hidden="true"
      ref={ref}
      className={wide ? 'gold-river' : 'gold-seal'}
      data-weave={form}
    >
      <svg
        viewBox="0 0 1000 300"
        preserveAspectRatio="none"
        fill="none"
        stroke={`url(#${gold})`}
      >
        <defs>
          <linearGradient
            id={gold}
            x2="100%"
            y2="35%"
            gradientUnits="userSpaceOnUse"
          >
            {[
              'brass',
              'cream',
              'brass',
              'brass-light',
              'cream',
              'brass',
              'cream',
              'brass-light',
            ].map((tone, i) => (
              <stop
                key={i}
                offset={i / 7}
                stopColor={`var(--color-editorial-${tone})`}
              />
            ))}
          </linearGradient>
        </defs>
        {form === 'psychology' &&
          [160, 315, 500, 685, 840].map((x, i) => (
            <g key={x} strokeWidth="2">
              <polyline
                points={`${x - 70},150 ${x},${i % 2 ? 70 : 224} ${x + 70},150`}
              />
              <circle cx={x} cy={i % 2 ? 70 : 224} r="10" fill="currentColor" />
            </g>
          ))}
        {form === 'training' &&
          [0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={90 + i * 170}
              y={220 - i * 46}
              width="138"
              height={58 + i * 46}
              strokeWidth="2"
              fill="var(--gilt-wash)"
            />
          ))}

        {Array.from({ length: count }, (_, i) => (
          <path
            key={i}
            vectorEffect="non-scaling-stroke"
            strokeWidth={i % 7 === 0 ? 1.15 : 0.7}
            opacity={i % 7 === 0 ? 0.97 : 0.42}
            d={`M0 150 Q250 ${20 + (i * 260) / count} 500 150 T1000 150`}
          />
        ))}
      </svg>
    </span>
  );
}
