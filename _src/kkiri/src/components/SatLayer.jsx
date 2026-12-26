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

/** 위성 사진. 이름표(BaseMap)보다 아래에 깐다. 브이월드는 국내만 있으므로 세계 사진 위에 겹친다 */
export default function SatLayer({ onFail }) {
  const map = useMap();
  const fail = useRef(onFail);
  fail.current = onFail;
  useEffect(() => {
    const pane = map.getPane('sat') || map.createPane('sat');
    pane.style.zIndex = 150;
    const shade = () => pane.classList.toggle('near-sat', map.getZoom() >= 7);
    shade();
    map.on('zoomend', shade);
    let loaded = false;
    let errors = 0;
    const layers = (VWORLD_KEY ? [EOX, VWORLD] : [EOX]).map(({ url, options }) => {
      const layer = L.tileLayer(url, { pane: 'sat', maxZoom: 20, ...options });
      layer.on('tileload', () => { loaded = true; });
      layer.on('tileerror', () => { if (++errors >= 4 && !loaded) { errors = -Infinity; fail.current?.(); } });
      return layer.addTo(map);
    });
    return () => { map.off('zoomend', shade); layers.forEach((l) => l.remove()); };
  }, [map]);
  return null;
}
