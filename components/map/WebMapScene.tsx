import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { colors } from '@/constants/theme';
import {
  MAP_LAYERS,
  MAP_SOURCES,
  MAP_STYLE_URL,
  MAPBOX_TOKEN,
  type LngLat,
  type MapLayer,
  type MapSceneProps,
} from '@/lib/mapbox';

const GL_JS = 'https://api.mapbox.com/mapbox-gl-js/v3.37.1/mapbox-gl';
/** Gives the page a real origin, which Mapbox's web workers need. */
const BASE_URL = 'https://localhost/';
const LAYOUT_KEYS = /^(lineCap|lineJoin|textField|textFont|textSize|textOffset|textAllowOverlap)$/;

/** The web version wants `line-color`, split into layout and paint. */
function toWebLayer({ id, source, type, style }: MapLayer) {
  const layout: Record<string, unknown> = {};
  const paint: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(style)) {
    const name = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    (LAYOUT_KEYS.test(key) ? layout : paint)[name] = value;
  }
  return { id, source, type, layout, paint };
}

/** JSON that is safe inside a <script> tag. */
const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

type Scene = Pick<MapSceneProps, 'shapes' | 'bounds' | 'padding' | 'ornamentBottom'> & {
  me: LngLat | null;
};

function page(scene: Scene, interactive: boolean) {
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link href="${GL_JS}.css" rel="stylesheet">
<style>
  html,body,#map{margin:0;height:100%;background:${colors.surface}}
  .mapboxgl-ctrl-bottom-left,.mapboxgl-ctrl-bottom-right{bottom:var(--ornament-bottom)}
  .me{width:14px;height:14px;border-radius:50%;background:#3B9DFF;border:3px solid #fff}
</style></head><body><div id="map"></div>
<script src="${GL_JS}.js"></script>
<script>
  var scene = ${json(scene)}, loaded = false, view = '', marker = null, map;
  function draw() {
    document.body.style.setProperty('--ornament-bottom', Math.max(0, scene.ornamentBottom - 8) + 'px');
    if (!loaded) return;
    Object.keys(scene.shapes).forEach(function (id) {
      map.getSource(id).setData(scene.shapes[id]);
    });
    if (scene.me) {
      if (!marker) {
        var dot = document.createElement('div');
        dot.className = 'me';
        marker = new mapboxgl.Marker({ element: dot }).setLngLat(scene.me).addTo(map);
      } else marker.setLngLat(scene.me);
    }
    var next = JSON.stringify([scene.bounds, scene.padding]);
    if (next !== view) {
      view = next;
      map.fitBounds([scene.bounds.sw, scene.bounds.ne], { padding: scene.padding, duration: 500 });
    }
  }
  window.updateScene = function (changes) {
    Object.assign(scene, changes);
    draw();
  };
  if (window.mapboxgl) {
    mapboxgl.accessToken = ${json(MAPBOX_TOKEN)};
    map = new mapboxgl.Map({
      container: 'map',
      style: ${json(MAP_STYLE_URL)},
      projection: 'mercator',
      bounds: [scene.bounds.sw, scene.bounds.ne],
      fitBoundsOptions: { padding: scene.padding },
      interactive: ${interactive},
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    map.addControl(new mapboxgl.AttributionControl({ compact: true }));
    map.touchZoomRotate.disableRotation();
    map.on('load', function () {
      ${json(MAP_SOURCES)}.forEach(function (id) {
        map.addSource(id, { type: 'geojson', data: scene.shapes[id] });
      });
      ${json(MAP_LAYERS.map(toWebLayer))}.forEach(function (layer) { map.addLayer(layer); });
      view = JSON.stringify([scene.bounds, scene.padding]);
      map.fitBounds([scene.bounds.sw, scene.bounds.ne], { padding: scene.padding, duration: 0 });
      loaded = true;
      draw();
    });
  }
  draw();
</script></body></html>`;
}

/** The runner's position, only when the app already has permission. */
function useMyPosition(enabled: boolean) {
  const [me, setMe] = useState<LngLat | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let subscription: Location.LocationSubscription | undefined;
    void (async () => {
      try {
        if (!(await Location.getForegroundPermissionsAsync()).granted || stopped) return;
        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5 },
          ({ coords }) => setMe([coords.longitude, coords.latitude]),
        );
        if (stopped) subscription.remove();
      } catch (e) {
        console.warn('NomadRun could not show your position on the map', e);
      }
    })();
    return () => {
      stopped = true;
      subscription?.remove();
    };
  }, [enabled]);
  return enabled ? me : null;
}

/** Mapbox's web map, because Expo Go cannot load the native one. */
export default function WebMapScene({
  shapes,
  bounds,
  padding,
  ornamentBottom,
  interactive,
  showUserLocation,
}: MapSceneProps) {
  const web = useRef<WebView<object>>(null);
  const me = useMyPosition(showUserLocation);
  const { top, right, bottom, left } = padding;
  const scene = { shapes, bounds, padding, ornamentBottom, me };
  // The page is built once; later changes are sent to it instead of reloading the map.
  const [html] = useState(() => page(scene, interactive));
  const send = (changes: Partial<Scene>) =>
    web.current?.injectJavaScript(`window.updateScene && updateScene(${json(changes)}); true;`);

  useEffect(() => send({ shapes }), [shapes]);
  useEffect(
    () => send({ bounds, padding: { top, right, bottom, left }, ornamentBottom }),
    [bounds, top, right, bottom, left, ornamentBottom],
  );
  useEffect(() => send({ me }), [me]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={interactive ? 'auto' : 'none'}>
      <WebView<object>
        ref={web}
        source={{ html, baseUrl: BASE_URL }}
        originWhitelist={['*']}
        style={{ backgroundColor: colors.surface }}
        scrollEnabled={false}
        // Changes sent while the page was still loading are lost, so send everything once more.
        onLoadEnd={() => send(scene)}
        onContentProcessDidTerminate={() => web.current?.reload()}
        onShouldStartLoadWithRequest={({ url }) => {
          if (!url.startsWith('http') || url.startsWith(BASE_URL)) return true;
          void Linking.openURL(url); // the Mapbox and OpenStreetMap credit links
          return false;
        }}
      />
    </View>
  );
}
