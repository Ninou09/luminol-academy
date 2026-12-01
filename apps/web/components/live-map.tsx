'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { addressCopy } from '../lib/contact-channels';
import {
  getVisitRoute,
  searchVisitOrigins,
  type MapPoint,
  type VisitRoute,
} from '../lib/visit-routing';
import { VisitMap } from './visit-map';
import styles from './address-card.module.css';

type LiveMapCopy = (typeof addressCopy)['en']['map'];
type OriginChoice = Awaited<ReturnType<typeof searchVisitOrigins>>[number];

export function LiveMap({
  latitude,
  longitude,
  language,
  copy,
  children,
}: {
  latitude: number;
  longitude: number;
  language: string;
  copy: LiveMapCopy;
  children: ReactNode;
}) {
  const [route, setRoute] = useState<VisitRoute | null>(null);
  const [origins, setOrigins] = useState<OriginChoice[]>([]);
  const [status, setStatus] = useState<'idle' | 'locating' | 'routing'>('idle');
  const [message, setMessage] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function start(next: 'locating' | 'routing') {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setStatus(next);
    setMessage('');
    setOrigins([]);
    return controller.signal;
  }

  async function draw(origin: MapPoint, signal: AbortSignal) {
    setStatus('routing');
    const result = await getVisitRoute(origin, [longitude, latitude], signal);
    if (signal.aborted) return;
    if (result) setRoute(result);
    else setMessage(copy.noRoute);
  }

  async function plan(
    resolve: (signal: AbortSignal) => Promise<void>,
    signal: AbortSignal,
  ) {
    try {
      await resolve(signal);
    } catch {
      if (!signal.aborted) setMessage(copy.unavailable);
    } finally {
      if (!signal.aborted) setStatus('idle');
    }
  }

  function search(query: string) {
    const signal = start('routing');
    void plan(async () => {
      const results = await searchVisitOrigins(query, signal);
      if (signal.aborted) return;
      const [first, second] = results;
      if (!first) setMessage(copy.noOrigin);
      else if (second) setOrigins(results);
      else await draw(first.point, signal);
    }, signal);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setMessage(copy.locationUnavailable);
      return;
    }
    const signal = start('locating');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!signal.aborted)
          void plan(
            () => draw([coords.longitude, coords.latitude], signal),
            signal,
          );
      },
      () => {
        if (signal.aborted) return;
        setStatus('idle');
        setMessage(copy.locationUnavailable);
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  const busy = status !== 'idle';
  const metric = (unit: 'kilometer' | 'minute', value: number) =>
    new Intl.NumberFormat(language, {
      style: 'unit',
      unit,
      maximumFractionDigits: unit === 'kilometer' ? 1 : 0,
    }).format(value);

  return (
    <div className={styles.card}>
      <VisitMap
        latitude={latitude}
        longitude={longitude}
        title={copy.mapTitle}
        unavailable={copy.mapUnavailable}
        route={route}
      />
      <div className={styles.body}>
        {children}
        <form
          className={styles.routeForm}
          onSubmit={(event) => {
            event.preventDefault();
            const query = event.currentTarget
              .querySelector('input')
              ?.value.trim();
            if (query && !busy) search(query);
          }}
        >
          <label htmlFor="route-origin">{copy.originLabel}</label>
          <div className={styles.routeRow}>
            <input
              id="route-origin"
              type="text"
              placeholder={copy.originPlaceholder}
              required
              minLength={2}
              maxLength={120}
            />
            <button type="submit" disabled={busy}>
              {copy.showRoute}
            </button>
          </div>
          <button
            type="button"
            className={styles.location}
            onClick={useMyLocation}
            disabled={busy}
          >
            {copy.useLocation}
          </button>
          <div className={styles.feedback} role="status">
            {status === 'locating'
              ? copy.locating
              : status === 'routing'
                ? copy.routing
                : message}
            {!busy && !message && route && origins.length === 0 && (
              <p data-visit-route-summary>
                {copy.driving} · {metric('kilometer', route.distance / 1000)} ·{' '}
                {metric('minute', route.duration / 60)}
              </p>
            )}
          </div>
          {origins.length > 0 && (
            <fieldset className={styles.choices}>
              <legend>{copy.chooseOrigin}</legend>
              {origins.map(({ label, point }) => (
                <button
                  key={`${label}-${point.join(',')}`}
                  type="button"
                  dir="auto"
                  onClick={() => {
                    const signal = start('routing');
                    void plan(() => draw(point, signal), signal);
                  }}
                >
                  {label}
                </button>
              ))}
            </fieldset>
          )}
        </form>
      </div>
    </div>
  );
}
