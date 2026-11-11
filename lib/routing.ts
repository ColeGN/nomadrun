import { distanceFromPoints, encodePolyline } from '@/lib/geo';
import type { SuggestedRoute } from '@/lib/routes';
import type { GpsPoint } from '@/types';

export type LatLng = { latitude: number; longitude: number };

export type RoadRouteResult = {
  coordinates: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
};

export type RouteStep = {
  instruction: string;
  distanceMeters: number;
  name?: string;
};

type Candidate = RoadRouteResult & {
  kind: 'loop' | 'out_and_back';
  label: string;
  score: number;
};

const OSRM_BASE = 'https://router.project-osrm.org';
const UB_FALLBACK: LatLng = { latitude: 47.9185, longitude: 106.9175 };

function offset(center: LatLng, eastM: number, northM: number): LatLng {
  const lat = center.latitude + northM / 111_320;
  const lon =
    center.longitude + eastM / (111_320 * Math.cos((center.latitude * Math.PI) / 180));
  return { latitude: lat, longitude: lon };
}

function asGps(coords: LatLng[]): GpsPoint[] {
  const now = Date.now();
  return coords.map((c, i) => ({
    ...c,
    altitude: null,
    speed: null,
    accuracy: 5,
    timestamp: now + i * 1000,
  }));
}

function bearingPoint(start: LatLng, bearingDeg: number, distanceM: number): LatLng {
  const br = (bearingDeg * Math.PI) / 180;
  return offset(start, Math.sin(br) * distanceM, Math.cos(br) * distanceM);
}

type OsrmRouteResponse = {
  code: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: { coordinates: [number, number][] };
    legs?: Array<{
      steps?: Array<{
        name?: string;
        distance: number;
        maneuver?: { type?: string; modifier?: string; instruction?: string };
      }>;
    }>;
  }>;
};

function stepInstruction(step: {
  name?: string;
  maneuver?: { type?: string; modifier?: string; instruction?: string };
}): string {
  if (step.maneuver?.instruction) return step.maneuver.instruction;
  const type = step.maneuver?.type ?? 'continue';
  const mod = step.maneuver?.modifier;
  const road = step.name?.trim();
  const turn = mod ? `${type} ${mod}` : type;
  if (road) return `${turn} on ${road}`;
  return turn.replace(/_/g, ' ');
}

/** Real road/path geometry via OSRM foot profile (running-friendly). */
export async function fetchRoadRoute(waypoints: LatLng[]): Promise<RoadRouteResult | null> {
  if (waypoints.length < 2) return null;
  const path = waypoints.map((p) => `${p.longitude},${p.latitude}`).join(';');
  const url =
    `${OSRM_BASE}/route/v1/foot/${path}` +
    `?overview=full&geometries=geojson&steps=true&annotations=false`;

  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as OsrmRouteResponse;
  if (data.code !== 'Ok' || !data.routes?.[0]) return null;

  const route = data.routes[0];
  const coordinates = route.geometry.coordinates.map(([lng, lat]) => ({
    latitude: lat,
    longitude: lng,
  }));
  if (coordinates.length < 2) return null;

  const steps: RouteStep[] = [];
  for (const leg of route.legs ?? []) {
    for (const step of leg.steps ?? []) {
      if (!step.distance || step.distance < 8) continue;
      steps.push({
        instruction: stepInstruction(step),
        distanceMeters: step.distance,
        name: step.name || undefined,
      });
    }
  }

  return {
    coordinates,
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    steps: steps.slice(0, 24),
  };
}

async function loopCandidate(
  start: LatLng,
  targetKm: number,
  rotationRad: number,
  radiusScale: number,
): Promise<Candidate | null> {
  // Roads stretch paths vs crow-flies; start slightly under target circumference.
  const meanR = ((targetKm * 1000) / (2 * Math.PI)) * radiusScale;
  const a = meanR * 1.25;
  const b = meanR / 1.25;
  const wps: LatLng[] = [start];
  for (let i = 1; i <= 3; i++) {
    const t = (i / 4) * Math.PI * 2 + rotationRad;
    const east = a * Math.cos(t);
    const north = b * Math.sin(t);
    wps.push(offset(start, east, north));
  }
  wps.push(start);

  const result = await fetchRoadRoute(wps);
  if (!result) return null;
  const km = result.distanceMeters / 1000;
  const distanceError = Math.abs(km - targetKm);
  // Prefer closer distance; slight bonus for loops (closed).
  const score = distanceError + result.durationSeconds / 100000;
  return {
    ...result,
    kind: 'loop',
    label: `Road loop · ${km.toFixed(1)} km`,
    score,
  };
}

async function outAndBackCandidate(
  start: LatLng,
  targetKm: number,
  bearingDeg: number,
): Promise<Candidate | null> {
  // Aim for half the distance one way; roads add detours.
  const oneWay = (targetKm * 1000) / 2 / 1.12;
  const turn = bearingPoint(start, bearingDeg, oneWay);
  const result = await fetchRoadRoute([start, turn, start]);
  if (!result) return null;
  const km = result.distanceMeters / 1000;
  const distanceError = Math.abs(km - targetKm);
  const score = distanceError + 0.15 + result.durationSeconds / 100000;
  return {
    ...result,
    kind: 'out_and_back',
    label: `Out & back · ${km.toFixed(1)} km`,
    score,
  };
}

function toSuggested(
  candidate: Candidate,
  targetKm: number,
  area: string,
): SuggestedRoute {
  const km = Math.round((candidate.distanceMeters / 1000) * 10) / 10;
  const match = Math.max(0, 100 - Math.abs(km - targetKm) * 12);
  const gps = asGps(candidate.coordinates);
  const measured = distanceFromPoints(gps) || candidate.distanceMeters;

  return {
    id: `road-${candidate.kind}-${Date.now()}-${Math.round(km * 10)}`,
    title:
      candidate.kind === 'loop'
        ? `Best ${targetKm} km road loop`
        : `Best ${targetKm} km out & back`,
    area,
    description: `Real streets & paths · ${km.toFixed(1)} km (target ${targetKm} km) · ${Math.round(match)}% match. Follow the orange line like Google Maps.`,
    distanceKm: Math.round((measured / 1000) * 10) / 10,
    elevationGainM: Math.round(targetKm * 7),
    difficulty: targetKm >= 18 ? 'hard' : targetKm >= 10 ? 'moderate' : 'easy',
    surface: 'road',
    tags: [
      'Road route',
      candidate.kind === 'loop' ? 'Loop' : 'Out & back',
      `${Math.round(match)}% match`,
    ],
    isLoop: candidate.kind === 'loop',
    coordinates: candidate.coordinates,
    polyline: encodePolyline(gps),
    steps: candidate.steps,
    provider: 'osrm',
  };
}

async function runPool<T>(jobs: Array<() => Promise<T>>, concurrency = 3): Promise<T[]> {
  const out: T[] = [];
  let i = 0;
  async function worker() {
    while (i < jobs.length) {
      const idx = i++;
      out[idx] = await jobs[idx]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker()));
  return out;
}

/**
 * Find the best runnable road route near `start` for ~targetKm.
 * Tries several loop sizes/rotations and out-and-back bearings, ranks by distance match.
 */
export async function findBestRoadRoutes(
  start: LatLng | null,
  targetKm: number,
): Promise<{ best: SuggestedRoute; alternatives: SuggestedRoute[]; origin: LatLng }> {
  const origin = start ?? UB_FALLBACK;
  const area = start ? 'Near you' : 'Ulaanbaatar';

  const jobs: Array<() => Promise<Candidate | null>> = [];

  // First pass: a few loop rotations at a mid scale + out-and-backs
  for (const rot of [0.3, 1.2, 2.2]) {
    jobs.push(() => loopCandidate(origin, targetKm, rot, 0.88));
  }
  for (const bearing of [45, 135, 225, 315]) {
    jobs.push(() => outAndBackCandidate(origin, targetKm, bearing));
  }

  let settled = await runPool(jobs, 3);
  let candidates = settled.filter((c): c is Candidate => c != null);

  // Refine: adjust radius on the best-scoring loop rotation
  const bestLoop = [...candidates]
    .filter((c) => c.kind === 'loop')
    .sort((a, b) => a.score - b.score)[0];
  if (bestLoop) {
    const refine = await runPool(
      [
        () => loopCandidate(origin, targetKm, 0.3, 0.78),
        () => loopCandidate(origin, targetKm, 0.3, 0.96),
        () => loopCandidate(origin, targetKm, 1.2, 0.96),
      ],
      2,
    );
    candidates = [...candidates, ...refine.filter((c): c is Candidate => c != null)];
  }

  if (!candidates.length) {
    throw new Error(
      'Could not reach the routing service. Check your connection and try again.',
    );
  }

  candidates.sort((a, b) => a.score - b.score);

  const unique: Candidate[] = [];
  for (const c of candidates) {
    if (unique.some((u) => Math.abs(u.distanceMeters - c.distanceMeters) < 180)) continue;
    unique.push(c);
    if (unique.length >= 4) break;
  }

  // Stagger timestamps in ids
  const routes = unique.map((c, i) => {
    const route = toSuggested(c, targetKm, area);
    return { ...route, id: `${route.id}-${i}` };
  });
  return { best: routes[0], alternatives: routes.slice(1), origin };
}

export async function resolveStartPoint(): Promise<LatLng> {
  try {
    const Location = await import('expo-location');
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return UB_FALLBACK;
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy?.Balanced ?? 3,
    });
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  } catch {
    return UB_FALLBACK;
  }
}
