import { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Polyline, Rect, Stop } from 'react-native-svg';
import { BorderPattern, brand, Wordmark } from '@/components/brand';
import { fonts } from '@/constants/fonts';
import { formatDuration, formatPace, metersToKm, fullDate } from '@/lib/format';
import { decodePolyline } from '@/lib/geo';
import { useT } from '@/lib/i18n';
import { isMapboxConfigured, staticSatellite } from '@/lib/mapbox';
import type { FeedPost } from '@/types';

const { gold: GOLD, cream: CREAM, ink: INK } = brand;
const LABEL = '#C9C4B8';

const MAP_HEIGHT = 280;
/** Keeps the route clear of the logo row above and the Mapbox credits below. */
const MAP_PADDING = { top: 56, right: 24, bottom: 40, left: 24 };

/** The run as a picture: route on a satellite photo, then the big numbers. */
export function RunPoster({ post }: { post: FeedPost }) {
  const t = useT();
  const [width, setWidth] = useState(0);
  const route = useMemo(() => decodePolyline(post.route_polyline), [post.route_polyline]);
  const map = useMemo(
    () =>
      width > 0 && route.length > 1
        ? staticSatellite(route, { width, height: MAP_HEIGHT }, MAP_PADDING)
        : null,
    [route, width],
  );
  const line = map?.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <View
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={{ backgroundColor: INK, borderRadius: 18, overflow: 'hidden' }}
    >
      {route.length > 1 ? (
        <View style={{ height: MAP_HEIGHT }}>
          {map ? (
            <>
              {isMapboxConfigured ? (
                <Image source={{ uri: map.uri }} style={StyleSheet.absoluteFill} />
              ) : null}
              <Svg width={width} height={MAP_HEIGHT} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={INK} stopOpacity={0.9} />
                    <Stop offset="0.55" stopColor={INK} stopOpacity={0.65} />
                    <Stop offset="1" stopColor={INK} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect width={width} height={80} fill="url(#shade)" />
                <G fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points={line} stroke={INK} strokeWidth={9} />
                  <Polyline points={line} stroke={GOLD} strokeWidth={5} />
                </G>
                <Circle cx={map.points[0].x} cy={map.points[0].y} r={7} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
              </Svg>
            </>
          ) : null}
        </View>
      ) : (
        <View style={{ height: 56 }} />
      )}

      <View style={styles.topRow}>
        <Wordmark size={12.5} color={CREAM} />
        <Text style={styles.small}>{fullDate(post.created_at)}</Text>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 }}>
        <Text style={{ color: CREAM, fontSize: 18, fontFamily: fonts.extrabold }}>{t(post.title)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={[styles.number, { fontSize: 72, lineHeight: 92 }]}>
            {metersToKm(post.distance_meters)}
          </Text>
          <Text style={[styles.number, { fontSize: 28, lineHeight: 40, color: GOLD }]}>KM</Text>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <Stat label={t('Time')} value={formatDuration(post.duration_seconds)} />
          <Stat label={t('Pace, /km')} value={formatPace(post.average_pace_seconds_per_km)} />
          {post.elevation_gain_meters != null ? (
            <Stat label={t('Climb, m')} value={String(Math.round(post.elevation_gain_meters))} />
          ) : (
            <Stat label={t('Best, /km')} value={formatPace(post.best_pace_seconds_per_km)} />
          )}
        </View>
      </View>

      {width > 0 ? (
        <View style={{ marginBottom: 4 }}>
          <BorderPattern width={width} color={GOLD} />
        </View>
      ) : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: LABEL, fontSize: 13, fontFamily: fonts.bold }}>{label}</Text>
      <Text style={[styles.number, { fontSize: 28, lineHeight: 38 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    position: 'absolute',
    top: 14,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  small: { color: CREAM, fontSize: 13, fontFamily: fonts.bold },
  number: { color: CREAM, fontFamily: fonts.number },
});
