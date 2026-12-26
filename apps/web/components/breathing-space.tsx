'use client';

import type { Locale } from '@luminol/localization';
import Image from 'next/image';
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { useMotionAllowed } from '../lib/calm-mode';
import { reviewedPhotos } from '../lib/reviewed-photos';
import { illustrativePhotoCredit } from '../lib/people-photos';

import styles from './breathing-space.module.css';

type Phase = 'inhale' | 'hold' | 'exhale';

/** Calming rhythm: 4 s in, 4 s hold, 6 s out (a longer exhale relaxes). */
const rhythm: Array<{ phase: Phase; seconds: number }> = [
  { phase: 'inhale', seconds: 4 },
  { phase: 'hold', seconds: 4 },
  { phase: 'exhale', seconds: 6 },
];
const cycleSeconds = rhythm.reduce((sum, step) => sum + step.seconds, 0);

function subscribeToPageVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

const pageIsVisible = () => document.visibilityState === 'visible';
const pageIsHidden = () => false;

const copy = {
  en: {
    eyebrow: 'A moment for you',
    title: 'Breathe with the light.',
    body: 'Psychology begins with noticing. Take one minute: follow the light as it grows and softens, and let your breath slow down with it.',
    start: 'Start breathing',
    pause: 'Pause',
    ready: 'Ready when you are',
    phases: { inhale: 'Breathe in', hold: 'Hold', exhale: 'Breathe out' },
    cycles: 'Breaths',
    note: 'A gentle relaxation exercise. It is not a substitute for professional care.',
  },
  fr: {
    eyebrow: 'Un moment pour vous',
    title: 'Respirez avec la lumière.',
    body: 'La psychologie commence par l’attention portée à soi. Prenez une minute : suivez la lumière qui grandit puis s’apaise, et laissez votre respiration ralentir avec elle.',
    start: 'Commencer',
    pause: 'Pause',
    ready: 'Quand vous voulez',
    phases: { inhale: 'Inspirez', hold: 'Retenez', exhale: 'Expirez' },
    cycles: 'Respirations',
    note: 'Un exercice de relaxation doux. Il ne remplace pas un accompagnement professionnel.',
  },
  ar: {
    eyebrow: 'لحظة من أجلك',
    title: 'تنفّس مع النور.',
    body: 'يبدأ علم النفس بالانتباه إلى الذات. خذ دقيقة واحدة: تابع النور وهو يتسع ثم يهدأ، ودع أنفاسك تتباطأ معه.',
    start: 'ابدأ التنفس',
    pause: 'إيقاف مؤقت',
    ready: 'عندما تكون مستعدًا',
    phases: { inhale: 'شهيق', hold: 'احبس النفس', exhale: 'زفير' },
    cycles: 'الأنفاس',
    note: 'تمرين استرخاء لطيف، ولا يُغني عن المرافقة المتخصصة.',
  },
} as const satisfies Record<Locale, unknown>;

export function BreathingSpace({ locale }: { locale: Locale }) {
  const text = copy[locale];
  const gradientId = useId();
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<Phase | null>(null);
  const [cycles, setCycles] = useState(0);
  const motion = useMotionAllowed();
  const pageVisible = useSyncExternalStore(
    subscribeToPageVisibility,
    pageIsVisible,
    pageIsHidden,
  );
  const orbRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!running || !pageVisible) return;
    const orb = orbRef.current;
    const ring = ringRef.current;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastPhase: Phase | null = null;
    let lastCycle = -1;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startedAt) / 1000;
      const cycle = Math.floor(elapsed / cycleSeconds);
      let within = elapsed % cycleSeconds;
      let step = rhythm[0]!;
      for (const candidate of rhythm) {
        step = candidate;
        if (within < candidate.seconds) break;
        within -= candidate.seconds;
      }
      const t = Math.min(1, within / step.seconds);
      const eased = 0.5 - Math.cos(Math.PI * t) / 2;
      // 0 = resting, 1 = full lungs.
      const fill =
        step.phase === 'inhale' ? eased : step.phase === 'hold' ? 1 : 1 - eased;
      if (motion) {
        orb?.style.setProperty('--breath', fill.toFixed(4));
        if (ring) ring.style.strokeDashoffset = String(1 - t);
      }
      if (countRef.current)
        countRef.current.textContent = String(
          Math.max(1, Math.ceil(step.seconds - within)),
        );
      if (step.phase !== lastPhase) {
        lastPhase = step.phase;
        setPhase(step.phase);
      }
      if (cycle !== lastCycle) {
        lastCycle = cycle;
        setCycles(cycle);
      }
      if (motion) frame = requestAnimationFrame(tick);
      else timer = setTimeout(() => tick(performance.now()), 250);
    };
    tick(startedAt);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      orb?.style.setProperty('--breath', '0');
      if (ring) ring.style.strokeDashoffset = '1';
    };
  }, [running, motion, pageVisible]);

  const toggle = () => {
    if (running) setPhase(null);
    setRunning(!running);
  };

  return (
    <section
      className={styles.space}
      aria-labelledby="breathing-title"
      data-breathing={running ? (phase ?? 'inhale') : 'idle'}
    >
      <Image
        className={styles.photo}
        src={reviewedPhotos.breathe.src}
        data-media-source={illustrativePhotoCredit.source}
        data-media-license={illustrativePhotoCredit.license}
        data-media-crop="center-center"
        alt=""
        fill
        sizes="(max-width: 800px) 1672px, 100vw"
        quality={90}
        aria-hidden="true"
      />
      <span className={styles.photoVeil} aria-hidden="true" />
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        <h2 id="breathing-title" className={styles.title}>
          {text.title}
        </h2>
        <p className={styles.body}>{text.body}</p>
        <button
          type="button"
          className={styles.control}
          onClick={toggle}
          aria-pressed={running}
        >
          <span aria-hidden="true">{running ? 'Ⅱ' : '▶'}</span>
          {running ? text.pause : text.start}
        </button>
        <p className={styles.note}>{text.note}</p>
      </div>

      <div className={styles.stage}>
        <div ref={orbRef} className={styles.orb} aria-hidden="true">
          <svg
            className={styles.flower}
            viewBox="0 0 240 240"
            data-breath-flower=""
          >
            <defs>
              <linearGradient
                id={`${gradientId}-petal`}
                x1="0"
                y1="0"
                x2="0.85"
                y2="1"
              >
                <stop offset="0" className={styles.petalTip} />
                <stop offset="0.52" className={styles.petalMid} />
                <stop offset="1" className={styles.petalBase} />
              </linearGradient>
              <radialGradient id={`${gradientId}-heart`}>
                <stop offset="0" className={styles.heartLight} />
                <stop offset="1" className={styles.heartEdge} />
              </radialGradient>
            </defs>
            <circle className={styles.flowerOrbit} cx="120" cy="120" r="109" />
            <circle
              className={styles.flowerOrbitFine}
              cx="120"
              cy="120"
              r="115"
            />
            <g className={styles.bloomOrbit} data-bloom-orbit="">
              {Array.from({ length: 8 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 45} 120 120)`}>
                  <path d="M120 2L122.5 8L129 10L122.5 12L120 18L117.5 12L111 10L117.5 8Z" />
                  <circle cx="120" cy="23" r="1.1" />
                </g>
              ))}
            </g>
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 30} 120 120)`}>
                <path
                  className={styles.outerPetal}
                  data-flower-petal=""
                  fill={`url(#${gradientId}-petal)`}
                  d="M120 120 C91 96 87 48 120 20 C153 48 149 96 120 120Z"
                />
                <path
                  className={styles.petalVein}
                  d="M120 115 Q110 68 120 26"
                />
              </g>
            ))}
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 45 + 22.5} 120 120)`}>
                <path
                  className={styles.innerPetal}
                  data-flower-petal=""
                  fill={`url(#${gradientId}-petal)`}
                  d="M120 120 C100 103 96 71 120 57 C144 71 140 103 120 120Z"
                />
              </g>
            ))}
            <circle
              className={styles.flowerHeart}
              cx="120"
              cy="120"
              r="17"
              fill={`url(#${gradientId}-heart)`}
            />
            <circle
              className={styles.flowerHeartRing}
              cx="120"
              cy="120"
              r="23"
            />
          </svg>
          <svg className={styles.ring} viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="56" pathLength={1} />
            <circle ref={ringRef} cx="60" cy="60" r="56" pathLength={1} />
          </svg>
        </div>
        <div className={styles.readout}>
          <p className={styles.phase} aria-live="polite">
            {running && phase ? text.phases[phase] : text.ready}
          </p>
          <p className={styles.meta} aria-hidden="true">
            <span ref={countRef} className={styles.count}>
              {running ? '' : '·'}
            </span>
            <span>
              {text.cycles} · {cycles}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
