import L from 'leaflet';
import { useEffect, useMemo, useState } from 'react';
import { Marker, useMap } from 'react-leaflet';
import { cell, monstersAround, REACH } from '../services/monsters.js';

const SIZE = 48;
const MOST = 6; // 한 화면에 이보다 많으면 지도를 가린다
const css = (id) => { const c = cell(id, SIZE); return `background-image:${c.backgroundImage};background-size:${c.backgroundSize};background-position:${c.backgroundPosition}`; };
const icon = (m, hits, near, push, ride) => L.divIcon({
  className: 'mon-box', iconSize: [SIZE, SIZE], iconAnchor: [SIZE / 2 - push[0], SIZE / 2 - push[1]],
  html: `<div class="mon ${ride ? 'ride' : near ? 'near' : 'far'} ${m.rare ? 'rare' : ''} ${hits > 2 ? 'got' : ''}"><i class="${hits ? 'hit' : ''}" style="${css(m.id)}"></i>${hits ? `<b>${[1, 2, 3].map((n) => `<u class="${n <= hits ? 'on' : ''}"></u>`).join('')}</b>` : ''}</div>`,
});

/** 물 위나 큰 찻길에 선 것은 그리지 않는다. 지도가 아직 안 왔으면 모른다(null) */
function badSpot(gl, m) {
  try {
    if (!gl?.isStyleLoaded?.()) return null;
    const p = gl.project([m.lng, m.lat]);
    const { clientWidth: w, clientHeight: h } = gl.getCanvas();
    if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) return null;
    return gl.queryRenderedFeatures([[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]]).some((f) => f.sourceLayer === 'water' || (f.sourceLayer === 'transportation' && /^(motorway|trunk|primary|rail)/.test(f.properties.class)));
  } catch { return null; }
}

function One({ m, push, ride, onCatch, onFar }) {
  const [hits, setHits] = useState(0);
  const near = !ride && m.m <= REACH;
  const look = useMemo(() => icon(m, hits, near, push, ride), [m.key, hits, near, ride, push[0], push[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (hits !== 3) return undefined;
    const t = setTimeout(() => onCatch(m), 420);
    return () => clearTimeout(t);
  }, [hits]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Marker position={[m.lat, m.lng]} icon={look} title={`${m.name}${near ? ', 세 번 누르면 잡습니다' : ''}`} alt={m.name} zIndexOffset={near ? 450 : -300} eventHandlers={{ click: () => (near ? setHits((n) => Math.min(3, n + 1)) : onFar(m)) }} />;
}

/** 내 둘레에 나온 몬스터. 가까이 볼 때만 그린다 */
export default function Monsters({ me, now, got, ride, glRef, onCatch, onFar }) {
  const map = useMap();
  const [, redraw] = useState(0);
  const [bad] = useState(() => new Map());
  useEffect(() => {
    const on = () => redraw((n) => n + 1);
    map.on('zoomend moveend', on);
    return () => map.off('zoomend moveend', on);
  }, [map]);
  if (map.getZoom() < 14.75) return null;
  const mine = map.latLngToLayerPoint([me.lat, me.lng]);
  // 가까운 것부터 자리를 잡고, 겹치는 먼 것은 그리지 않는다. 확대하면 나온다
  const placed = [];
  return monstersAround(me, now).filter((m) => {
    if (got.includes(m.key)) return false;
    if (bad.get(m.key) == null) { const b = badSpot(glRef.current, m); if (b != null) bad.set(m.key, b); }
    if (bad.get(m.key)) return false;
    const p = map.latLngToLayerPoint([m.lat, m.lng]);
    if ((ride || m.m > REACH) && (p.distanceTo(mine) < 54 || placed.some((q) => q.distanceTo(p) < 46))) return false;
    placed.push(p);
    return true;
  }).slice(0, MOST).map((m) => {
    // 내 얼굴에 가려 누를 수 없는 것은 옆으로 비켜 그린다
    const p = map.latLngToLayerPoint([m.lat, m.lng]).subtract(mine);
    const d = Math.hypot(p.x, p.y);
    const push = ride || d >= 54 ? [0, 0] : d < 1 ? [54, 0] : [Math.round((p.x / d) * (54 - d)), Math.round((p.y / d) * (54 - d))];
    return <One key={m.key} m={m} push={push} ride={ride} onCatch={onCatch} onFar={onFar} />;
  });
}
