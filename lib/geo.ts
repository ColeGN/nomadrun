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

/** Drop impossible GPS jumps (> 12 m/s ~ 43 km/h) and low-accuracy points. */
export function filterGpsNoise(points: GpsPoint[]): GpsPoint[] {
  if (points.length === 0) return [];
  const cleaned: GpsPoint[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    const curr = points[i];
    if (curr.accuracy != null && curr.accuracy > 45) continue;
    const dt = Math.max((curr.timestamp - prev.timestamp) / 1000, 0.001);
    const dist = haversineMeters(prev, curr);
    const speed = dist / dt;
    if (speed > 12) continue;
    if (dist < 0.5 && dt < 1) continue;
    cleaned.push(curr);
  }
  return cleaned;
}

export function distanceFromPoints(points: GpsPoint[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineMeters(points[i - 1], points[i]);
  }
  return total;
}

export function computeSplits(points: GpsPoint[]): KmSplit[] {
  const splits: KmSplit[] = [];
  if (points.length < 2) return splits;

  let cum = 0;
  let kmIndex = 1;
  let splitStartTs = points[0].timestamp;

  for (let i = 1; i < points.length; i++) {
    const seg = haversineMeters(points[i - 1], points[i]);
    cum += seg;
    while (cum >= kmIndex * 1000) {
      const durationSeconds = (points[i].timestamp - splitStartTs) / 1000;
      splits.push({
        km: kmIndex,
        durationSeconds,
        paceSecondsPerKm: durationSeconds,
      });
      splitStartTs = points[i].timestamp;
      kmIndex += 1;
    }
  }
  return splits;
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
