import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Mapbox, {
  Camera,
  CircleLayer,
  LineLayer,
  LocationPuck,
  MapView,
  ShapeSource,
  SymbolLayer,
} from '@rnmapbox/maps';
import {
  MAP_LAYERS,
  MAP_SOURCES,
  MAP_STYLE_URL,
  MAPBOX_TOKEN,
  type MapLayer,
  type MapSceneProps,
} from '@/lib/mapbox';

void Mapbox.setAccessToken(MAPBOX_TOKEN);

function renderLayer(layer: MapLayer) {
  if (layer.type === 'line') return <LineLayer key={layer.id} id={layer.id} style={layer.style} />;
  if (layer.type === 'circle') {
    return <CircleLayer key={layer.id} id={layer.id} style={layer.style} />;
  }
  return <SymbolLayer key={layer.id} id={layer.id} style={layer.style} />;
}

/** Mapbox's native map, for development and store builds. */
export default function NativeMapScene({
  shapes,
  bounds,
  padding,
  ornamentBottom,
  interactive,
  showUserLocation,
}: MapSceneProps) {
  const { top, right, bottom, left } = padding;
  const cameraPadding = useMemo(
    () => ({ paddingTop: top, paddingRight: right, paddingBottom: bottom, paddingLeft: left }),
    [top, right, bottom, left],
  );

  return (
    <MapView
      style={StyleSheet.absoluteFill}
      styleURL={MAP_STYLE_URL}
      scrollEnabled={interactive}
      zoomEnabled={interactive}
      pitchEnabled={false}
      rotateEnabled={false}
      scaleBarEnabled={false}
      logoPosition={{ bottom: ornamentBottom, left: 8 }}
      attributionPosition={{ bottom: ornamentBottom, right: 8 }}
      // On Android, share images can only capture the slower TextureView.
      surfaceView={interactive}
    >
      <Camera
        defaultSettings={{ bounds, padding: cameraPadding }}
        bounds={bounds}
        padding={cameraPadding}
        animationMode="easeTo"
        animationDuration={500}
      />
      {MAP_SOURCES.map((source) => (
        <ShapeSource key={source} id={source} shape={shapes[source]}>
          {MAP_LAYERS.filter((layer) => layer.source === source).map(renderLayer)}
        </ShapeSource>
      ))}
      {showUserLocation ? <LocationPuck pulsing="default" /> : null}
    </MapView>
  );
}
