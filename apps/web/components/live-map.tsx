'use client';

import { useState } from 'react';

import styles from './address-card.module.css';

type LiveMapCopy = {
  mapTitle: string;
  originLabel: string;
  originPlaceholder: string;
  showRoute: string;
  useLocation: string;
  locating: string;
  locationUnavailable: string;
};

/**
 * The map shows the academy. Directions open in Google Maps using its public URL API.
 */
export function LiveMap({
  latitude,
  longitude,
  language,
  copy,
}: {
  latitude: number;
  longitude: number;
  language: string;
  copy: LiveMapCopy;
}) {
  const destination = `${latitude},${longitude}`;
  const placeSrc = `https://www.google.com/maps?q=${destination}&z=17&hl=${language}&output=embed`;
  const [status, setStatus] = useState<'idle' | 'locating' | 'error'>('idle');

  function openDirections(origin: string) {
    const directions = new URL('https://www.google.com/maps/dir/');
    directions.search = new URLSearchParams({
      api: '1',
      destination,
      origin,
    }).toString();
    window.location.assign(directions.href);
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) {
      setStatus('error');
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStatus('idle');
        openDirections(
          `${position.coords.latitude},${position.coords.longitude}`,
        );
      },
      () => setStatus('error'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  return (
    <div className={styles.liveMap}>
      <iframe
        className={styles.mapFrame}
        title={copy.mapTitle}
        src={placeSrc}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <form
        className={styles.routeForm}
        onSubmit={(event) => {
          event.preventDefault();
          const origin = event.currentTarget
            .querySelector('input')
            ?.value.trim();
          if (origin) openDirections(origin);
        }}
      >
        <label htmlFor="route-origin">{copy.originLabel}</label>
        <div className={styles.routeRow}>
          <input
            id="route-origin"
            type="text"
            autoComplete="street-address"
            placeholder={copy.originPlaceholder}
            required
            maxLength={200}
            pattern={String.raw`.*\S.*`}
          />
          <button type="submit">{copy.showRoute}</button>
        </div>
        <div className={styles.routeRow}>
          <button
            type="button"
            className={styles.ghost}
            onClick={useMyLocation}
            disabled={status === 'locating'}
          >
            {status === 'locating' ? copy.locating : copy.useLocation}
          </button>
        </div>
        {status === 'error' ? (
          <p role="status" className={styles.routeError}>
            {copy.locationUnavailable}
          </p>
        ) : null}
      </form>
    </div>
  );
}
