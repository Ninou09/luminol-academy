'use client';

import { useEffect, useRef, useState } from 'react';
import type { Map as LeafletMap, LayerGroup, LatLngTuple } from 'leaflet';
import type * as Leaflet from 'leaflet';
import type { MapPoint, VisitRoute } from '../lib/visit-routing';
import 'leaflet/dist/leaflet.css';
import styles from './address-card.module.css';

function latLng([longitude, latitude]: MapPoint): LatLngTuple {
  return [latitude, longitude];
}

export function VisitMap({
  latitude,
  longitude,
  title,
  unavailable,
  route,
}: {
  latitude: number;
  longitude: number;
  title: string;
  unavailable: string;
  route: VisitRoute | null;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState<{
    map: LeafletMap;
    routes: LayerGroup;
    leaflet: typeof Leaflet;
  } | null>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    void import('leaflet')
      .then((leaflet) => {
        if (disposed) return;
        map = leaflet
          .map(element, { scrollWheelZoom: false })
          .setView([latitude, longitude], 16);
        const tiles = leaflet.tileLayer(
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          },
        );
        let loaded = 0;
        let errors = 0;
        tiles.on('loading', () => {
          loaded = 0;
          errors = 0;
        });
        tiles.on('tileload', () => {
          loaded += 1;
          if (!disposed) setFailed(false);
        });
        tiles.on('tileerror', () => {
          errors += 1;
        });
        tiles.on('load', () => {
          if (!disposed && loaded + errors > 0) setFailed(loaded === 0);
        });
        tiles.addTo(map);
        leaflet
          .circleMarker([latitude, longitude], {
            radius: 8,
            color: '#ffffff',
            weight: 2,
            fillColor: '#087e9d',
            fillOpacity: 1,
          })
          .addTo(map)
          .bindTooltip('Luminol Academy');
        setReady({ map, routes: leaflet.layerGroup().addTo(map), leaflet });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      map?.remove();
    };
  }, [latitude, longitude]);

  useEffect(() => {
    if (!ready) return;
    ready.routes.clearLayers();
    if (!route) return;
    const points = route.points.map(latLng);
    ready.leaflet
      .polyline(points, { color: '#ffffff', weight: 8, opacity: 0.88 })
      .addTo(ready.routes);
    const line = ready.leaflet
      .polyline(points, { color: '#156bd5', weight: 5 })
      .addTo(ready.routes);
    const start = points[0];
    if (start) {
      ready.leaflet
        .circleMarker(start, {
          radius: 6,
          color: '#ffffff',
          weight: 2,
          fillColor: '#156bd5',
          fillOpacity: 1,
        })
        .addTo(ready.routes);
    }
    ready.map.fitBounds(line.getBounds(), {
      padding: [28, 28],
      maxZoom: 16,
      animate: false,
    });
  }, [ready, route]);

  return (
    <div
      ref={host}
      className={styles.mapFrame}
      role="region"
      aria-label={title}
      data-visit-map
    >
      {failed && (
        <p className={styles.mapStatus} role="status" dir="auto">
          {unavailable}
        </p>
      )}
    </div>
  );
}
