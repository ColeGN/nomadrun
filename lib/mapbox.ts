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
