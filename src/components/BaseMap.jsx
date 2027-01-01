import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { serveIcons } from '../mapIcons.js';
import { loadSpots, mapStyle } from '../mapStyle.js';

const ATTR = '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://openmaptiles.org">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &middot; 제한 속도 국토교통부·경찰청(참고용)';
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** 큰 제목으로 쓸 동네 이름: 화면 가운데에서 가장 가까운 지명 */
function nearestPlace(gl, map, offsetY, anchor) {
  if (!gl.getSource('omt') || !gl.isSourceLoaded('omt')) return undefined;
  const size = map.getSize();
  const c = map.getContainer().parentElement.classList.contains('spinning') ? map.getCenter() : map.containerPointToLatLng([size.x / 2, (size.y - offsetY) / 2]);
  const z = map.getZoom();
  const want = z >= 13.5 ? ['suburb', 'quarter', 'neighbourhood', 'village', 'hamlet'] : z >= 10.5 ? ['city', 'town'] : z >= 8.5 ? ['state', 'province'] : ['country'];
  // 나라 전체를 볼 때는 화면 가운데가 바다나 옆 나라이기 쉬워, 보이는 가족이 있는 나라로 정한다
  const from = z < 8.5 && anchor && map.getBounds().contains(anchor) ? anchor : c;
  let best = null;
  for (const f of gl.querySourceFeatures('omt', { sourceLayer: 'place' })) {
    const name = f.properties['name:ko'] || f.properties.name;
    if (!name || f.geometry.type !== 'Point' || !want.includes(f.properties.class)) continue;
    const [lng, lat] = f.geometry.coordinates;
    const d = map.distance(from, [lat, lng]);
    if (!best || d < best.d) best = { name, d };
  }
  return { 조선민주주의인민공화국: '북한', 제주특별자치도: '제주도', 강원특별자치도: '강원도', 전북특별자치도: '전라북도' }[best?.name] || best?.name;
}

/** 우리 색 벡터 지도. WebGL 을 못 쓰거나 서버가 응답하지 않으면 기본 그림 지도로 바꾼다 */
export default function BaseMap({ mode, sat = false, offsetY, anchor, onPlaceName, gone, pins, glRef }) {
  const map = useMap();
  const own = useRef(null);
  const gl = glRef || own;
  const live = useRef({});
  live.current = { offsetY, anchor, onPlaceName, mode, sat, gone, pins };
  const raster = useRef(null);

  useEffect(() => {
    let gone = false;
    let layer = null;
    // 벡터 지도가 만들어지다 만 상태면 지우는 중에도 오류가 날 수 있다
    const drop = () => {
      try {
        if (layer) map.removeLayer(layer);
      } catch {
        layer._container?.remove();
      }
    };
    const fallback = () => {
      if (gone || layer?.isRaster) return;
      drop();
      gl.current = null;
      layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: OSM });
      layer.isRaster = true;
      layer.addTo(map);
      raster.current = layer;
      layer.setOpacity(live.current.sat ? 0 : 1);
    };
    const tellName = () => {
      const m = gl.current;
      if (!m || !live.current.onPlaceName) return;
      const name = nearestPlace(m, map, live.current.offsetY || 0, live.current.anchor);
      if (name) live.current.onPlaceName(name);
    };
    (async () => {
      if (!document.createElement('canvas').getContext('webgl2')) throw new Error('webgl2');
      const { createGlLayer } = await import('./glLayer.js');
      if (gone) return;
      layer = createGlLayer({ style: mapStyle(live.current.mode, live.current.sat, live.current.gone, live.current.pins), attribution: ATTR });
      layer.addTo(map);
      const m = layer.getMaplibreMap();
      gl.current = m;
      serveIcons(m);
      loadSpots().then((d) => !gone && (m.isStyleLoaded() ? m.getSource('spots')?.setData(d) : m.once('idle', () => m.getSource('spots')?.setData(d)))).catch(() => { /* 명소 없이도 지도는 보인다 */ });
      let ok = false;
      m.on('data', (e) => { if (e.sourceId === 'omt' && e.isSourceLoaded) ok = true; });
      m.on('idle', tellName);
      m.once('idle', () => { map.getContainer().dataset.drawn = '1'; }); // 여는 화면(Curtain)을 걷는 신호
      setTimeout(() => !ok && fallback(), 12_000);
    })().catch(fallback);
    map.on('moveend', tellName);
    return () => {
      gone = true;
      map.off('moveend', tellName);
      drop();
      gl.current = null;
    };
  }, [map]);

  // 출처 글씨는 ⓘ 로 접어 둔다. 처음 쓰는 폰에서만 잠깐 펼쳐 보여 준다
  useEffect(() => {
    const box = map.attributionControl?.getContainer();
    if (!box) return undefined;
    let seen = true;
    try { seen = localStorage.getItem('kkiri.credit') === '1'; localStorage.setItem('kkiri.credit', '1'); } catch { /* 접힌 채로 시작한다 */ }
    box.classList.toggle('folded', seen);
    box.setAttribute('role', 'button');
    box.setAttribute('aria-label', '지도 출처');
    let t = seen ? 0 : setTimeout(() => box.classList.add('folded'), 5000);
    const flip = (e) => {
      if (e.target.closest('a')) return;
      clearTimeout(t);
      if (!box.classList.toggle('folded')) t = setTimeout(() => box.classList.add('folded'), 8000);
    };
    box.addEventListener('click', flip);
    return () => { clearTimeout(t); box.removeEventListener('click', flip); };
  }, [map]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else {
      gl.current?.setStyle(mapStyle(mode, sat, gone, pins));
      raster.current?.setOpacity(sat ? 0 : 1);
    }
  }, [mode, sat, gone, pins]);
  return null;
}
