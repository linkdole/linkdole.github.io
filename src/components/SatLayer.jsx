import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { VWORLD_KEY } from '../config.js';

const EOX = {
  url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg',
  options: { maxNativeZoom: 14, className: 'far-photo', attribution: '<a href="https://cloudless.eox.at">EOxCloudless</a> by <a href="https://eox.at">EOX</a> (Contains modified Copernicus Sentinel data 2024)' },
};
const VWORLD = {
  url: `https://api.vworld.kr/req/wmts/1.0.0/${encodeURIComponent(VWORLD_KEY)}/Satellite/{z}/{y}/{x}.jpeg`,
  options: { minZoom: 7, maxNativeZoom: 19, attribution: '<a href="https://www.vworld.kr">브이월드</a> 국토교통부' },
};

/** 위성 사진 한 장의 주소 */
export const satTile = (z, x, y) => VWORLD.url.replace('{z}', z).replace('{x}', x).replace('{y}', y);

/** 국내 사진이 있는 곳인가 (대마도·규슈는 뺀다) */
export const inKorea = (lat, lng) => (lat > 32.9 && lat < 38.8 && lng > 124.4 && lng < (lat < 34.95 ? 129.05 : 129.75)) || (lat > 37 && lat < 37.8 && lng > 130.6 && lng < 132.1);

/** 위성 사진. 이름표(BaseMap)보다 아래에 깐다. 브이월드는 국내만, 국내에서 볼 때만 되므로 세계 사진 위에 겹치고, 안 되면 조용히 빼고 세계 사진만 쓴다 */
export default function SatLayer({ onFail }) {
  const map = useMap();
  const fail = useRef(onFail);
  fail.current = onFail;
  useEffect(() => {
    const pane = map.getPane('sat') || map.createPane('sat');
    pane.style.zIndex = 150;
    /** 한 장도 못 받고 네 번 실패하면 안 되는 것으로 본다 */
    const watch = (layer, onDead) => {
      let loaded = false;
      let errors = 0;
      layer.on('tileload', () => { loaded = true; });
      layer.on('tileerror', () => { if (++errors >= 4 && !loaded) { errors = -Infinity; onDead(); } });
      return layer;
    };
    const far = watch(L.tileLayer(EOX.url, { pane: 'sat', maxZoom: 20, ...EOX.options }), () => fail.current?.()).addTo(map);
    let near = VWORLD_KEY ? watch(L.tileLayer(VWORLD.url, { pane: 'sat', maxZoom: 20, ...VWORLD.options }), () => { near?.remove(); near = null; shade(); }) : null;
    const shade = () => {
      const { lat, lng } = map.getCenter();
      const here = Boolean(near) && map.getZoom() >= 7 && (map.getZoom() < 10 || inKorea(lat, lng));
      pane.classList.toggle('near-sat', here);
      if (near && here !== map.hasLayer(near)) { if (here) near.addTo(map); else near.remove(); }
    };
    shade();
    map.on('moveend', shade);
    return () => { map.off('moveend', shade); near?.remove(); far.remove(); };
  }, [map]);
  return null;
}
