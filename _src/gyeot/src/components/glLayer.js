// 용량이 커서 지도를 처음 그릴 때만 따로 받는다
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import plugin from '@maplibre/maplibre-gl-leaflet';

maplibregl.setWorkerUrl(workerUrl);

export function createGlLayer({ style, attribution }) {
  const make = plugin.maplibreGL || plugin.default?.maplibreGL || window.L?.maplibreGL;
  const layer = make({ style, attributionControl: false, localIdeographFontFamily: "'IBM Plex Sans KR', 'Apple SD Gothic Neo', sans-serif" });
  layer.getAttribution = () => attribution;
  return layer;
}
