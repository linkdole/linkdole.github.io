import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { VWORLD_KEY } from '../config.js';

const EOX = {
  url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg',
  options: { maxNativeZoom: 14, zIndex: -1, className: 'far-photo', attribution: '<a href="https://cloudless.eox.at">EOxCloudless</a> by <a href="https://eox.at">EOX</a> (Contains modified Copernicus Sentinel data 2024)' },
};
const VWORLD = {
  url: `https://api.vworld.kr/req/wmts/1.0.0/${encodeURIComponent(VWORLD_KEY)}/Satellite/{z}/{y}/{x}.jpeg`,
  options: { minZoom: 7, maxNativeZoom: 19, attribution: '<a href="https://www.vworld.kr">브이월드</a> 국토교통부' },
};

/** 폰에서는 손을 뗀 뒤에야 사진을 받는 것이 기본이라 빈 곳이 보인다. 움직이는 동안에도 받고, 화면 밖 pad 만큼 미리 받아 둔다 */
const makeAhead = () => L.TileLayer.extend({
  options: { pane: 'sat', maxZoom: 20, updateWhenIdle: false, updateInterval: 120, keepBuffer: 3, pad: 128 },
  _getTiledPixelBounds(center) {
    const b = L.TileLayer.prototype._getTiledPixelBounds.call(this, center);
    const pad = [this.options.pad, this.options.pad];
    return L.bounds(b.min.subtract(pad), b.max.add(pad));
  },
});
let Ahead = null;
const ahead = (src, more) => new (Ahead ||= makeAhead())(src.url, { ...src.options, ...more });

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
    const far = watch(ahead(EOX), () => fail.current?.()).addTo(map);
    let near = VWORLD_KEY ? watch(ahead(VWORLD), () => { near?.remove(); near = null; shade(); }) : null;
    // 자세한 사진이 오기 전에 보이는 밑그림. 같은 사진의 큰 조각이라 색이 같고, 몇 장이면 화면보다 훨씬 넓게 덮는다
    const under = ahead(VWORLD, { minZoom: 16, maxNativeZoom: 15, zIndex: 0, pad: 256 });
    const shade = () => {
      const { lat, lng } = map.getCenter();
      const here = Boolean(near) && map.getZoom() >= 7 && (map.getZoom() < 10 || inKorea(lat, lng));
      pane.classList.toggle('near-sat', here);
      if (near && here !== map.hasLayer(near)) { if (here) near.addTo(map); else near.remove(); }
      if (here !== map.hasLayer(under)) { if (here) under.addTo(map); else under.remove(); }
    };
    shade();
    map.on('moveend', shade);
    return () => { map.off('moveend', shade); near?.remove(); under.remove(); far.remove(); };
  }, [map]);
  return null;
}
