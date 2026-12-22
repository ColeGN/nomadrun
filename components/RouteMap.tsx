import { type ComponentType, useMemo } from 'react';
import { Text, View } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import type { Feature, FeatureCollection, Point } from 'geojson';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';
import { kmMarkersAlong } from '@/lib/directions';
import { decodePolyline } from '@/lib/geo';
import { isMapboxConfigured, type LngLat, type MapSceneProps } from '@/lib/mapbox';
import type { GpsPoint } from '@/types';
import { useT } from '@/lib/i18n';

// Loaded on demand: importing the native map crashes Expo Go, and the real app does not need the web one.
const MapScene: ComponentType<MapSceneProps> = isRunningInExpoGo()
  ? require('./map/WebMapScene').default
  : require('./map/NativeMapScene').default;

type LatLng = { latitude: number; longitude: number };

export type RouteMapEdgePadding = { top: number; right: number; bottom: number; left: number };

/** Default camera inset so start/end pins sit just inside the map edges. */
export const DEFAULT_ROUTE_EDGE_PADDING: RouteMapEdgePadding = {
  top: 36,
  right: 36,
  bottom: 36,
  left: 36,
};

type Props = {
  points?: GpsPoint[];
  polyline?: string;
  /** Ghost / planned route under the live track. */
  plannedCoordinates?: LatLng[];
  height?: number;
  interactive?: boolean;
  showUserLocation?: boolean;
  /** Space covered by overlays, kept clear of the route and the Mapbox logo. */
  edgePadding?: RouteMapEdgePadding;
  /** Label the distance along the line. `auto` spaces the labels out on longer routes. */
  kmMarkers?: 'auto' | 'every';
  /** Dots where the route turns. */
  turnCoordinates?: LatLng[];
  /** Zoom to this place. Clearing it shows the whole route again. */
  focus?: LatLng | null;
};

/** Smallest distance shown from the middle to the edge, in degrees (about 130 m). */
const MIN_HALF_SPAN = 0.0012;
const NO_COORDS: LatLng[] = [];

const position = (c: LatLng): LngLat => [c.longitude, c.latitude];

function boundsOf(coords: LatLng[]) {
  let [south, north, west, east] = [90, -90, 180, -180];
  for (const { latitude, longitude } of coords) {
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
  }
  const lat = (south + north) / 2;
  const lng = (west + east) / 2;
  const halfLat = Math.max((north - south) / 2, MIN_HALF_SPAN);
  const halfLng = Math.max((east - west) / 2, MIN_HALF_SPAN);
  return {
    ne: [lng + halfLng, lat + halfLat] as LngLat,
    sw: [lng - halfLng, lat - halfLat] as LngLat,
  };
}

function lineShape(coords: LatLng[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features:
      coords.length > 1
        ? [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: coords.map(position) },
            },
          ]
        : [],
  };
}

function pointShape(items: { at: LatLng; label?: string; color?: string }[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: items.map(
      ({ at, ...properties }): Feature<Point> => ({
        type: 'Feature',
        properties,
        geometry: { type: 'Point', coordinates: position(at) },
      }),
    ),
  };
}

export function RouteMap({
  points,
  polyline,
  plannedCoordinates,
  height = 180,
  interactive = false,
  showUserLocation = false,
  edgePadding = DEFAULT_ROUTE_EDGE_PADDING,
  kmMarkers,
  turnCoordinates = NO_COORDS,
  focus,
}: Props) {
  const t = useT();
  const track = useMemo<LatLng[]>(
    () => (points?.length ? points : decodePolyline(polyline ?? '')),
    [points, polyline],
  );
  const planned = plannedCoordinates ?? NO_COORDS;
  // Prefer the full planned course for camera so live crumbs don't crop the route out.
  const course = planned.length > 1 ? planned : track;

  const bounds = useMemo(() => boundsOf(focus ? [focus] : course), [focus, course]);
  const plannedShape = useMemo(() => lineShape(planned), [planned]);
  const trackShape = useMemo(() => lineShape(track), [track]);
  const turnShape = useMemo(
    () => pointShape(turnCoordinates.map((at) => ({ at }))),
    [turnCoordinates],
  );
  const kmShape = useMemo(() => {
    const every = kmMarkers ? kmMarkersAlong(course, 1) : [];
    const spacing = kmMarkers === 'every' || every.length <= 6 ? 1 : every.length <= 12 ? 2 : 5;
    return pointShape(
      every
        .filter((m) => m.km % spacing === 0)
        .map((m) => ({ at: m.coordinate, label: t('{0} km', [m.km]) })),
    );
  }, [kmMarkers, course, t]);
  const endsShape = useMemo(() => {
    if (!course.length) return pointShape([]);
    const start = course[0];
    const end = course[course.length - 1];
    const closed = end.latitude === start.latitude && end.longitude === start.longitude;
    return pointShape([
      { at: start, label: t('Start'), color: colors.primary },
      ...(closed ? [] : [{ at: end, label: t('Finish'), color: colors.secondary }]),
    ]);
  }, [course, t]);
  const focusShape = useMemo(() => pointShape(focus ? [{ at: focus }] : []), [focus]);

  const shapes = useMemo(
    () => ({
      planned: plannedShape,
      track: trackShape,
      turns: turnShape,
      ends: endsShape,
      km: kmShape,
      focus: focusShape,
    }),
    [plannedShape, trackShape, turnShape, endsShape, kmShape, focusShape],
  );

  if (!course.length || !isMapboxConfigured) {
    return (
      <GlassSurface radius={16} style={{ height }}>
        <View style={{ height }} className="items-center justify-center px-4">
          {course.length ? (
            <Text className="text-center text-xs text-muted">
              {__DEV__ ? t('Add EXPO_PUBLIC_MAPBOX_TOKEN (starts with pk.) to .env and restart Expo.') : t('Map unavailable')}
            </Text>
          ) : null}
        </View>
      </GlassSurface>
    );
  }

  // Mapbox requires its logo and attribution to stay visible, so keep them above any overlay.
  const ornamentBottom = Math.max(8, edgePadding.bottom - DEFAULT_ROUTE_EDGE_PADDING.bottom + 8);

  return (
    <View className="overflow-hidden rounded-2xl" style={{ height }}>
      <MapScene
        // Fit the route again when the map changes size.
        key={height}
        shapes={shapes}
        bounds={bounds}
        padding={edgePadding}
        ornamentBottom={ornamentBottom}
        interactive={interactive}
        showUserLocation={showUserLocation}
      />
    </View>
  );
}
