import { z } from 'zod';

const pointSchema = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);

export type MapPoint = z.infer<typeof pointSchema>;
export type VisitRoute = {
  points: MapPoint[];
  distance: number;
  duration: number;
};

const placesSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: pointSchema }),
      properties: z.object({
        name: z.string().optional(),
        street: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        countrycode: z.string().optional(),
      }),
    }),
  ),
});

const routeSchema = z.object({
  routes: z
    .array(
      z.object({
        geometry: z.object({ coordinates: z.array(pointSchema).min(2) }),
        distance: z.number().nonnegative(),
        duration: z.number().nonnegative(),
      }),
    )
    .optional(),
});

async function readProvider(url: URL, signal: AbortSignal) {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  });
  if (!response.ok) throw new Error('Map provider unavailable');
  return (await response.json()) as unknown;
}

export async function searchVisitOrigins(query: string, signal: AbortSignal) {
  const url = new URL('https://photon.komoot.io/api/');
  url.search = new URLSearchParams({
    q: query,
    bbox: '-8.7,18.9,12.2,37.3',
    limit: '5',
  }).toString();
  const result = placesSchema.parse(await readProvider(url, signal));
  return result.features.flatMap(({ geometry, properties }) => {
    if (properties.countrycode !== 'DZ') return [];
    const label = [
      ...new Set(
        [
          properties.name,
          properties.street,
          properties.city,
          properties.state,
        ].filter(Boolean),
      ),
    ].join(', ');
    return label ? [{ label, point: geometry.coordinates }] : [];
  });
}

export async function getVisitRoute(
  start: MapPoint,
  end: MapPoint,
  signal: AbortSignal,
) {
  const url = new URL(
    `https://routing.openstreetmap.de/routed-car/route/v1/driving/${start.join(',')};${end.join(',')}`,
  );
  url.search = 'overview=simplified&geometries=geojson&alternatives=false';
  const [route] =
    routeSchema.parse(await readProvider(url, signal)).routes ?? [];
  return route
    ? {
        points: route.geometry.coordinates,
        distance: route.distance,
        duration: route.duration,
      }
    : null;
}
