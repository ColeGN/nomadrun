import { StyleSheet, View } from 'react-native';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { colors } from '@/constants/theme';
import { decodePolyline } from '@/lib/geo';
import type { GpsPoint } from '@/types';

type Props = {
  points?: GpsPoint[];
  polyline?: string;
  height?: number;
  interactive?: boolean;
};

export function RouteMap({ points, polyline, height = 180, interactive = false }: Props) {
  const coords =
    points && points.length
      ? points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }))
      : decodePolyline(polyline ?? '');

  if (!coords.length) {
    return <View className="rounded-2xl bg-surface-2" style={{ height }} />;
  }

  const mid = coords[Math.floor(coords.length / 2)];

  return (
    <View className="overflow-hidden rounded-2xl border border-border" style={{ height }}>
      <MapView
        style={StyleSheet.absoluteFill}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        pitchEnabled={false}
        rotateEnabled={false}
        initialRegion={{
          latitude: mid.latitude,
          longitude: mid.longitude,
          latitudeDelta: 0.04,
          longitudeDelta: 0.04,
        }}
        customMapStyle={darkMap}
      >
        <Polyline coordinates={coords} strokeColor={colors.primary} strokeWidth={4} />
        <Marker coordinate={coords[0]} pinColor={colors.primary} />
        <Marker coordinate={coords[coords.length - 1]} pinColor={colors.secondary} />
      </MapView>
    </View>
  );
}

const darkMap = [
  { elementType: 'geometry', stylers: [{ color: '#1C1D26' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8B8E9A' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2A2B36' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0B0B0F' }] },
];
