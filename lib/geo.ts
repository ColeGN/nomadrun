import type { GpsPoint, KmSplit } from '@/types';

const EARTH_RADIUS_M = 6371000;

export function haversineMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function distanceFromPoints(points: GpsPoint[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineMeters(points[i - 1], points[i]);
  }
  return total;
}

/** Height changes smaller than this are GPS noise. */
const CLIMB_STEP_M = 4;

/** Total metres climbed, or null when the phone recorded no height. */
export function elevationGain(points: GpsPoint[]): number | null {
  const heights = points.flatMap((p) => (p.altitude == null ? [] : [p.altitude]));
  if (heights.length < 2) return null;
  let gain = 0;
  let low = heights[0];
  let high = heights[0];
  for (const height of heights) {
    if (height > high) high = height;
    else if (high - height >= CLIMB_STEP_M) {
      if (high - low >= CLIMB_STEP_M) gain += high - low;
      low = high = height;
    } else if (height < low) low = high = height;
  }
  return high - low >= CLIMB_STEP_M ? gain + high - low : gain;
}

export function bestPaceFromSplits(splits: KmSplit[]) {
  if (!splits.length) return 0;
  return Math.min(...splits.map((s) => s.paceSecondsPerKm));
}

/** Compact polyline-ish encoding for storage (lat,lng;lat,lng). */
export function encodePolyline(points: GpsPoint[]) {
  return points
    .filter((_, i) => i % 2 === 0 || i === points.length - 1)
    .map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`)
    .join(';');
}

export function decodePolyline(polyline: string): { latitude: number; longitude: number }[] {
  if (!polyline) return [];
  return polyline
    .split(';')
    .map((pair) => {
      const [lat, lng] = pair.split(',').map(Number);
      return { latitude: lat, longitude: lng };
    })
    .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
}
