import { distanceFromPoints, encodePolyline, haversineMeters } from '@/lib/geo';
import type { GpsPoint } from '@/types';

export type RouteSurface = 'road' | 'trail' | 'mixed';
export type RouteDifficulty = 'easy' | 'moderate' | 'hard';

export type RouteTurn = {
  instruction: string;
  distanceMeters: number;
  name?: string;
};

export type SuggestedRoute = {
  id: string;
  title: string;
  area: string;
  description: string;
  distanceKm: number;
  elevationGainM: number;
  difficulty: RouteDifficulty;
  surface: RouteSurface;
  tags: string[];
  /** Closed loop preferred for training runs. */
  isLoop: boolean;
  coordinates: { latitude: number; longitude: number }[];
  polyline: string;
  /** Turn-by-turn from road router (Google/OSRM-style). */
  steps?: RouteTurn[];
  provider?: 'osrm' | 'curated' | 'generated';
};

const UB = { latitude: 47.9185, longitude: 106.9175 };

/** Offset meters → lat/lng near a center point. */
function offset(
  center: { latitude: number; longitude: number },
  eastM: number,
  northM: number,
) {
  const lat = center.latitude + northM / 111_320;
  const lon =
    center.longitude + eastM / (111_320 * Math.cos((center.latitude * Math.PI) / 180));
  return { latitude: lat, longitude: lon };
}

/** Build a smooth closed ellipse of approx `distanceKm`. */
export function generateLoop(
  center: { latitude: number; longitude: number },
  distanceKm: number,
  opts?: { aspect?: number; rotationRad?: number; points?: number },
): { latitude: number; longitude: number }[] {
  const aspect = opts?.aspect ?? 1.35;
  const rotation = opts?.rotationRad ?? 0.35;
  const n = opts?.points ?? 64;
  // Perimeter of ellipse ≈ 2π * sqrt((a²+b²)/2). Set mean radius so path ≈ distance.
  const meanR = (distanceKm * 1000) / (2 * Math.PI);
  const a = meanR * Math.sqrt(aspect);
  const b = meanR / Math.sqrt(aspect);

  const coords: { latitude: number; longitude: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = a * Math.cos(t);
    const y = b * Math.sin(t);
    const east = x * Math.cos(rotation) - y * Math.sin(rotation);
    const north = x * Math.sin(rotation) + y * Math.cos(rotation);
    coords.push(offset(center, east, north));
  }
  return coords;
}

function asGps(coords: { latitude: number; longitude: number }[]): GpsPoint[] {
  const now = Date.now();
  return coords.map((c, i) => ({
    ...c,
    altitude: null,
    speed: null,
    accuracy: 5,
    timestamp: now + i * 1000,
  }));
}

function finalize(
  partial: Omit<SuggestedRoute, 'distanceKm' | 'polyline' | 'coordinates'> & {
    coordinates: { latitude: number; longitude: number }[];
  },
): SuggestedRoute {
  const gps = asGps(partial.coordinates);
  const meters = distanceFromPoints(gps);
  return {
    ...partial,
    distanceKm: Math.round((meters / 1000) * 10) / 10,
    polyline: encodePolyline(gps),
  };
}

/** Landmark-inspired training loops around Ulaanbaatar. */
function curatedRoutes(): SuggestedRoute[] {
  const sukh = generateLoop(UB, 5.2, { aspect: 1.2, rotationRad: 0.1 });
  const zaisanCenter = { latitude: 47.863, longitude: 106.908 };
  const zaisan = generateLoop(zaisanCenter, 10.1, { aspect: 1.5, rotationRad: -0.4 });
  const tuulCenter = { latitude: 47.905, longitude: 106.89 };
  const tuul = generateLoop(tuulCenter, 15.2, { aspect: 2.1, rotationRad: 0.05 });
  const ringCenter = { latitude: 47.91, longitude: 106.92 };
  const ring = generateLoop(ringCenter, 20.2, { aspect: 1.4, rotationRad: 0.55 });
  const halfCenter = { latitude: 47.915, longitude: 106.905 };
  const half = generateLoop(halfCenter, 21.2, { aspect: 1.6, rotationRad: -0.2 });
  const morning = generateLoop(
    { latitude: 47.922, longitude: 106.925 },
    3.2,
    { aspect: 1.1, rotationRad: 0.8 },
  );
  const bogdTrail = generateLoop(
    { latitude: 47.845, longitude: 106.98 },
    12.4,
    { aspect: 1.8, rotationRad: 1.1 },
  );

  return [
    finalize({
      id: 'ub-morning-3',
      title: 'Sunrise city shakeout',
      area: 'Sukhbaatar',
      description: 'Flat neighborhood loop — perfect warm-up or easy recovery.',
      elevationGainM: 35,
      difficulty: 'easy',
      surface: 'road',
      tags: ['Easy', 'Flat', 'Beginner'],
      isLoop: true,
      coordinates: morning,
    }),
    finalize({
      id: 'ub-sukh-5',
      title: 'Sukhbaatar 5K classic',
      area: 'Downtown UB',
      description: 'The go-to 5K around the square and side streets. Smooth pavement.',
      elevationGainM: 60,
      difficulty: 'easy',
      surface: 'road',
      tags: ['5K', 'Road', 'Popular'],
      isLoop: true,
      coordinates: sukh,
    }),
    finalize({
      id: 'ub-zaisan-10',
      title: 'Zaisan climb 10K',
      area: 'Zaisan',
      description: 'Rolling hills with a memorial climb. Best tempo or strength day.',
      elevationGainM: 220,
      difficulty: 'hard',
      surface: 'mixed',
      tags: ['Hills', 'Tempo', '10K'],
      isLoop: true,
      coordinates: zaisan,
    }),
    finalize({
      id: 'ub-bogd-12',
      title: 'Bogd foothills trail',
      area: 'Bogd Khan',
      description: 'Dirt and packed trail under the mountain — quieter than downtown.',
      elevationGainM: 280,
      difficulty: 'hard',
      surface: 'trail',
      tags: ['Trail', 'Scenic'],
      isLoop: true,
      coordinates: bogdTrail,
    }),
    finalize({
      id: 'ub-tuul-15',
      title: 'Tuul riverside 15K',
      area: 'Tuul River',
      description: 'Longer riverside stretch with shade and steady footing.',
      elevationGainM: 110,
      difficulty: 'moderate',
      surface: 'road',
      tags: ['Long run', 'Flat-ish'],
      isLoop: true,
      coordinates: tuul,
    }),
    finalize({
      id: 'ub-ring-20',
      title: 'Greater UB 20K ring',
      area: 'City ring',
      description: 'Best all-around 20 km loop — mix of avenues and quieter belts.',
      elevationGainM: 180,
      difficulty: 'moderate',
      surface: 'road',
      tags: ['20K', 'Endurance', 'Best pick'],
      isLoop: true,
      coordinates: ring,
    }),
    finalize({
      id: 'ub-half-21',
      title: 'Half-marathon rehearsal',
      area: 'West–east corridor',
      description: '21.1-style loop for race practice. Save for long-run Sundays.',
      elevationGainM: 200,
      difficulty: 'hard',
      surface: 'road',
      tags: ['Half', 'Race prep'],
      isLoop: true,
      coordinates: half,
    }),
  ];
}

export const SUGGESTED_ROUTES = curatedRoutes();

export const DISTANCE_FILTERS_KM = [3, 5, 10, 12, 15, 20, 21] as const;

export function routesNearDistance(targetKm: number, toleranceKm = 2.5): SuggestedRoute[] {
  return SUGGESTED_ROUTES.filter((r) => Math.abs(r.distanceKm - targetKm) <= toleranceKm).sort(
    (a, b) => Math.abs(a.distanceKm - targetKm) - Math.abs(b.distanceKm - targetKm),
  );
}

export function bestRouteForDistance(targetKm: number): SuggestedRoute {
  const near = routesNearDistance(targetKm, 4);
  if (near.length) return near[0];
  // Fallback: generate a custom loop downtown sized to the target.
  const coords = generateLoop(UB, targetKm, { aspect: 1.35, rotationRad: 0.25 });
  return finalize({
    id: `custom-${targetKm}`,
    title: `Custom ${targetKm} km loop`,
    area: 'Near you',
    description: `Generated training loop sized to ~${targetKm} km starting downtown.`,
    elevationGainM: Math.round(targetKm * 8),
    difficulty: targetKm >= 15 ? 'moderate' : 'easy',
    surface: 'road',
    tags: ['Custom', 'Generated'],
    isLoop: true,
    coordinates: coords,
  });
}

export function customLoopNear(
  center: { latitude: number; longitude: number },
  targetKm: number,
): SuggestedRoute {
  const coords = generateLoop(center, targetKm, {
    aspect: 1.4,
    rotationRad: (targetKm % 7) * 0.12,
  });
  return finalize({
    id: `near-${Date.now()}`,
    title: `${targetKm} km near you`,
    area: 'Your location',
    description: `A closed loop of about ${targetKm} km centered on where you are now.`,
    elevationGainM: Math.round(targetKm * 9),
    difficulty: targetKm >= 18 ? 'hard' : targetKm >= 10 ? 'moderate' : 'easy',
    surface: 'road',
    tags: ['Near me', 'Generated'],
    isLoop: true,
    coordinates: coords,
  });
}

export function estimateFinishMinutes(distanceKm: number, paceSecPerKm = 360) {
  return Math.round((distanceKm * paceSecPerKm) / 60);
}

export function routeProgressMeters(
  planned: { latitude: number; longitude: number }[],
  current: { latitude: number; longitude: number },
) {
  if (!planned.length) return 0;
  let best = Infinity;
  let bestIdx = 0;
  for (let i = 0; i < planned.length; i++) {
    const d = haversineMeters(planned[i], current);
    if (d < best) {
      best = d;
      bestIdx = i;
    }
  }
  let along = 0;
  for (let i = 1; i <= bestIdx; i++) {
    along += haversineMeters(planned[i - 1], planned[i]);
  }
  return along;
}
