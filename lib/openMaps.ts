import { Alert, Linking, Platform } from 'react-native';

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
  // Deduplicate consecutive identical samples
  return out.filter((p, i, arr) => {
    if (i === 0) return true;
    const prev = arr[i - 1];
    return p.latitude !== prev.latitude || p.longitude !== prev.longitude;
  });
}

function fmt(p: LatLng) {
  return `${p.latitude},${p.longitude}`;
}

/** Google Maps walking directions for a multi-point run route. */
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
    middle.length > 0 ? `&waypoints=${middle.map(fmt).join('|')}` : '';

  return (
    `https://www.google.com/maps/dir/?api=1` +
    `&origin=${origin}` +
    `&destination=${destination}` +
    waypoints +
    `&travelmode=walking`
  );
}

/** Native Google Maps app URL when installed (falls back to https). */
export function googleMapsAppUrl(coords: LatLng[]): string {
  const points = sampleWaypoints(coords, 8);
  if (points.length < 2) {
    const p = points[0] ?? { latitude: 47.9185, longitude: 106.9175 };
    return Platform.select({
      ios: `comgooglemaps://?q=${fmt(p)}`,
      android: `geo:${fmt(p)}?q=${fmt(p)}`,
      default: googleMapsDirectionsUrl(coords),
    })!;
  }

  const origin = fmt(points[0]);
  const destination = fmt(points[points.length - 1]);
  const middle = points.slice(1, -1);
  const waypoints =
    middle.length > 0 ? `&waypoints=${middle.map(fmt).join('|')}` : '';

  if (Platform.OS === 'ios') {
    return (
      `comgooglemaps://?saddr=${origin}&daddr=${destination}` +
      (middle.length
        ? `&waypoints=${middle.map(fmt).join('|')}`
        : '') +
      `&directionsmode=walking`
    );
  }

  // Android prefers the universal https intent (opens app if installed).
  return (
    `https://www.google.com/maps/dir/?api=1` +
    `&origin=${origin}` +
    `&destination=${destination}` +
    waypoints +
    `&travelmode=walking`
  );
}

export async function openRouteInGoogleMaps(coords: LatLng[]) {
  if (!coords.length) {
    Alert.alert('No route', 'Find a route first, then open it in Google Maps.');
    return;
  }

  const httpsUrl = googleMapsDirectionsUrl(coords);
  const appUrl = googleMapsAppUrl(coords);

  try {
    if (Platform.OS === 'ios') {
      const canApp = await Linking.canOpenURL(appUrl);
      if (canApp) {
        await Linking.openURL(appUrl);
        return;
      }
    }
    await Linking.openURL(httpsUrl);
  } catch {
    try {
      await Linking.openURL(httpsUrl);
    } catch {
      Alert.alert('Could not open Maps', 'Install Google Maps or try again.');
    }
  }
}
