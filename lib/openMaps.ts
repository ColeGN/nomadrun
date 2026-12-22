import { Alert, Linking } from 'react-native';
import { translate as t } from '@/lib/i18n';

export type LatLng = { latitude: number; longitude: number };

/** Evenly sample waypoints so Google Maps URL stays under the limit (~8 stops). */
export function sampleWaypoints(coords: LatLng[], maxPoints = 8): LatLng[] {
  if (coords.length <= maxPoints) return coords;
  const out: LatLng[] = [];
  const last = coords.length - 1;
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round((i / (maxPoints - 1)) * last);
    out.push(coords[idx]);
  }
  return out.filter((p, i, arr) => {
    if (i === 0) return true;
    const prev = arr[i - 1];
    return p.latitude !== prev.latitude || p.longitude !== prev.longitude;
  });
}

function fmt(p: LatLng) {
  return `${p.latitude},${p.longitude}`;
}

/**
 * Universal Google Maps directions URL (https).
 * Prefer this for loops/out-and-backs — native iOS comgooglemaps:// drops waypoints
 * and collapses same origin/destination into a zero-length route.
 */
export function googleMapsDirectionsUrl(coords: LatLng[]): string {
  const points = sampleWaypoints(coords, 8);
  if (points.length < 2) {
    const p = points[0] ?? { latitude: 47.9185, longitude: 106.9175 };
    return `https://www.google.com/maps/search/?api=1&query=${fmt(p)}`;
  }

  const origin = fmt(points[0]);
  const destination = fmt(points[points.length - 1]);
  const middle = points.slice(1, -1);
  const waypoints =
    middle.length > 0 ? `&waypoints=${encodeURIComponent(middle.map(fmt).join('|'))}` : '';

  return (
    `https://www.google.com/maps/dir/?api=1` +
    `&origin=${encodeURIComponent(origin)}` +
    `&destination=${encodeURIComponent(destination)}` +
    waypoints +
    `&travelmode=walking`
  );
}

export async function openRouteInGoogleMaps(coords: LatLng[]) {
  if (!coords.length) {
    Alert.alert(t('No route'), t('Find a route first, then open it in Google Maps.'));
    return;
  }

  const httpsUrl = googleMapsDirectionsUrl(coords);

  try {
    await Linking.openURL(httpsUrl);
  } catch {
    Alert.alert(t('Could not open Maps'), t('Install Google Maps or try again.'));
  }
}
