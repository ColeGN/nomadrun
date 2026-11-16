import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, type Region } from 'react-native-maps';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';
import { decodePolyline } from '@/lib/geo';
import type { GpsPoint } from '@/types';

type LatLng = { latitude: number; longitude: number };

type Props = {
  points?: GpsPoint[];
  polyline?: string;
  /** Ghost / planned route under the live track. */
  plannedCoordinates?: LatLng[];
  height?: number;
  interactive?: boolean;
  showUserLocation?: boolean;
  fitKey?: string | number;
};

function regionFor(coords: LatLng[]): Region {
  const lats = coords.map((c) => c.latitude);
  const lngs = coords.map((c) => c.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;
  const latDelta = Math.max((maxLat - minLat) * 1.45, 0.02);
  const lngDelta = Math.max((maxLng - minLng) * 1.45, 0.02);
  return {
    latitude: midLat,
    longitude: midLng,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

export function RouteMap({
  points,
  polyline,
  plannedCoordinates,
  height = 180,
  interactive = false,
  showUserLocation = false,
  fitKey,
}: Props) {
  const mapRef = useRef<MapView | null>(null);
  const didFitPlanned = useRef<string | number | null>(null);

  const trackCoords =
    points && points.length
      ? points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }))
      : decodePolyline(polyline ?? '');

  const planned = plannedCoordinates ?? [];
  const hasPlanned = planned.length > 1;

  // Prefer the full planned course for camera so live crumbs don't crop the route out.
  const fitCoords = hasPlanned ? planned : trackCoords;

  useEffect(() => {
    if (!fitCoords.length || !mapRef.current) return;
    // When a planned route is shown, fit once per fitKey — not on every GPS tick.
    if (hasPlanned) {
      if (didFitPlanned.current === fitKey) return;
      didFitPlanned.current = fitKey ?? 'planned';
    }
    mapRef.current.fitToCoordinates(fitCoords, {
      edgePadding: { top: 36, right: 36, bottom: 36, left: 36 },
      animated: true,
    });
  }, [fitKey, hasPlanned, fitCoords.length]);

  if (!fitCoords.length) {
    return <GlassSurface radius={16} style={{ height }}><View style={{ height }} /></GlassSurface>;
  }

  const start = planned[0] ?? trackCoords[0];
  const end = planned[planned.length - 1] ?? trackCoords[trackCoords.length - 1];

  return (
    <View className="overflow-hidden rounded-2xl" style={{ height }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        pitchEnabled={false}
        rotateEnabled={false}
        showsUserLocation={showUserLocation}
        initialRegion={regionFor(fitCoords)}
        customMapStyle={darkMap}
      >
        {planned.length > 1 ? (
          <Polyline coordinates={planned} strokeColor={`${colors.secondary}AA`} strokeWidth={4} />
        ) : null}
        {trackCoords.length > 1 ? (
          <Polyline coordinates={trackCoords} strokeColor={colors.primary} strokeWidth={5} />
        ) : null}
        {start ? <Marker coordinate={start} pinColor={colors.primary} title="Start" /> : null}
        {end && (end.latitude !== start?.latitude || end.longitude !== start?.longitude) ? (
          <Marker coordinate={end} pinColor={colors.secondary} title="Finish" />
        ) : null}
      </MapView>
    </View>
  );
}

const darkMap = [
  { elementType: 'geometry', stylers: [{ color: '#1C1D26' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8B8E9A' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2A2B36' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0B0B0F' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#15161C' }] },
];
