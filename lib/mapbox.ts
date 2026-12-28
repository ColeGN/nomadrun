import type { CircleLayerStyle, LineLayerStyle, SymbolLayerStyle } from '@rnmapbox/maps';
import type { FeatureCollection } from 'geojson';
import { colors } from '@/constants/theme';

// Only types may come from @rnmapbox/maps here: loading it crashes Expo Go.

/** Public tokens start with `pk.`. Secret `sk.` tokens must never ship in the app. */
export const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN?.trim() ?? '';
export const isMapboxConfigured = MAPBOX_TOKEN.startsWith('pk.');

export const MAP_STYLE_URL = 'mapbox://styles/mapbox/satellite-streets-v12';

export const MAP_SOURCES = ['planned', 'track', 'turns', 'ends', 'km', 'focus'] as const;
export type MapSource = (typeof MAP_SOURCES)[number];

export type LngLat = [number, number];

/** Everything a map renderer needs to draw a route. */
export type MapSceneProps = {
  shapes: Record<MapSource, FeatureCollection>;
  bounds: { ne: LngLat; sw: LngLat };
  padding: { top: number; right: number; bottom: number; left: number };
  /** Distance of the Mapbox logo and attribution from the bottom edge. */
  ornamentBottom: number;
  interactive: boolean;
  showUserLocation: boolean;
};

export type MapLayer = { id: string; source: MapSource } & (
  | { type: 'line'; style: LineLayerStyle }
  | { type: 'circle'; style: CircleLayerStyle }
  | { type: 'symbol'; style: SymbolLayerStyle }
);

// The dark edge keeps lines readable on bright satellite photos.
const line = {
  lineCap: 'round',
  lineJoin: 'round',
  lineBorderColor: colors.bg,
  lineBorderWidth: 1.5,
} as const;
const label: SymbolLayerStyle = {
  textField: ['get', 'label'],
  textFont: ['DIN Pro Bold', 'Arial Unicode MS Bold'],
  textSize: 12,
  textAllowOverlap: true,
  textColor: colors.ink,
  textHaloColor: colors.bg,
  textHaloWidth: 2,
};

/** Drawn in this order, the last one on top. */
export const MAP_LAYERS: MapLayer[] = [
  {
    id: 'planned-line',
    source: 'planned',
    type: 'line',
    style: { ...line, lineColor: colors.secondary, lineWidth: 6 },
  },
  {
    id: 'track-line',
    source: 'track',
    type: 'line',
    style: { ...line, lineColor: colors.primary, lineWidth: 7 },
  },
  {
    id: 'turn-dots',
    source: 'turns',
    type: 'circle',
    style: {
      circleRadius: 3.5,
      circleColor: colors.ink,
      circleStrokeColor: colors.secondary,
      circleStrokeWidth: 2,
    },
  },
  {
    id: 'end-dots',
    source: 'ends',
    type: 'circle',
    style: {
      circleRadius: 7,
      circleColor: ['get', 'color'],
      circleStrokeColor: colors.ink,
      circleStrokeWidth: 2,
    },
  },
  { id: 'end-labels', source: 'ends', type: 'symbol', style: { ...label, textOffset: [0, 1.4] } },
  { id: 'km-labels', source: 'km', type: 'symbol', style: label },
  {
    id: 'focus-ring',
    source: 'focus',
    type: 'circle',
    style: {
      circleRadius: 12,
      circleOpacity: 0,
      circleStrokeColor: colors.primary,
      circleStrokeWidth: 4,
    },
  },
];

type Coordinate = { latitude: number; longitude: number };

/** Mapbox zoom levels count in 512-pixel tiles. */
const TILE_SIZE = 512;
const MAX_STATIC_ZOOM = 16;

/** Web Mercator position, from 0 to 1 across the world. */
function mercator({ latitude, longitude }: Coordinate) {
  const lat = (latitude * Math.PI) / 180;
  return {
    x: (longitude + 180) / 360,
    y: (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2,
  };
}

/**
 * A satellite photo that fits the whole route, and where each route point lands on it.
 * A plain picture is much lighter than a live map, so lists can show many.
 * The Mapbox logo and credits are part of the picture: keep its bottom edge visible.
 */
export function staticSatellite(
  route: Coordinate[],
  size: { width: number; height: number },
  padding: MapSceneProps['padding'],
  /** Without credits in the picture, show them next to it: Mapbox and OpenStreetMap require it. */
  { credits = true } = {},
) {
  const world = route.map(mercator);
  const xs = world.map((p) => p.x);
  const ys = world.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const fit = Math.min(
    (size.width - padding.left - padding.right) / Math.max(maxX - minX, 1e-9),
    (size.height - padding.top - padding.bottom) / Math.max(maxY - minY, 1e-9),
  );
  // Mapbox rounds zoom to two decimals; rounding down here keeps the route inside.
  const zoom = Math.min(MAX_STATIC_ZOOM, Math.floor(Math.log2(fit / TILE_SIZE) * 100) / 100);
  const scale = TILE_SIZE * 2 ** zoom;
  // Move the center so the route sits in the middle of the padded area.
  const centerX = (minX + maxX) / 2 + (padding.right - padding.left) / 2 / scale;
  const centerY = (minY + maxY) / 2 + (padding.bottom - padding.top) / 2 / scale;
  const longitude = centerX * 360 - 180;
  const latitude = (Math.atan(Math.sinh(Math.PI * (1 - 2 * centerY))) * 180) / Math.PI;

  return {
    uri:
      `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/` +
      `${longitude.toFixed(6)},${latitude.toFixed(6)},${zoom.toFixed(2)}/` +
      `${size.width}x${size.height}@2x?access_token=${MAPBOX_TOKEN}` +
      (credits ? '' : '&attribution=false&logo=false'),
    points: world.map((p) => ({
      x: (p.x - centerX) * scale + size.width / 2,
      y: (p.y - centerY) * scale + size.height / 2,
    })),
  };
}
