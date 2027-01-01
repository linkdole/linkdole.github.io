import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Marker, useMap } from 'react-leaflet';
import { cupsAround, skipCup } from '../services/cups.js';
import { cell, cozyHour, isLost, lineUp, reachOf, ruleOf } from '../services/monsters.js';

const SIZE = 48;
const REACH_NEAR = 80; // 이 안의 것은 겹쳐도 그린다
const MOST = 8; // 한 화면에 이보다 많으면 지도를 가린다
const art = (m) => (m.cup ? `background:url(${m.art}) center bottom/contain no-repeat` : css(m.id, sizeOf(m)));
const css = (id, size) => { const c = cell(id, size); return `background-image:${c.backgroundImage};background-size:${c.backgroundSize};background-position:${c.backgroundPosition}`; };
const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5 1.3-7.1L1.8 9.2l7.1-.9z"/></svg>';
const BIG = 76;
const sizeOf = (m) => (m.boss ? BIG : SIZE);
const PURSE = '<svg viewBox="0 0 24 24"><path fill="#e0191f" d="M8.2 8.5h7.6c3.4 2.6 5 5.3 5 8 0 3.5-3.6 5.5-8.8 5.5s-8.8-2-8.8-5.5c0-2.7 1.6-5.4 5-8z"/><path fill="#e0191f" d="M7 2.5l2.5 1 2.5-1.3 2.5 1.3 2.5-1-1.6 5H8.6z"/><path stroke="#ffd65c" stroke-width="2.2" stroke-linecap="round" d="M7.5 8h9"/><circle cx="12" cy="15.5" r="3.2" fill="#ffd65c"/></svg>';
const icon = (m, hits, need, near, push, ride, spent) => L.divIcon({
  className: 'mon-box', iconSize: [sizeOf(m), sizeOf(m)], iconAnchor: [sizeOf(m) / 2 - push[0], sizeOf(m) / 2 - push[1]],
  html: `<div class="mon ${ride ? 'ride' : near ? 'near' : 'far'} ${m.rare ? 'rare' : ''} ${m.boss ? 'boss' : ''} ${m.event && !m.boss ? 'event' : ''} ${m.yang ? 'yang' : ''} ${m.local ? 'local' : ''} ${m.cup ? 'cup' : ''} ${hits >= need ? 'got' : ''}"><i class="${hits ? 'hit' : ''}" style="${art(m)}"></i>${m.boss ? `<s>${m.solo ? '부대장' : '대장'}</s>` : m.rare || m.local ? `<s>${STAR}</s>` : m.event ? `<s>${PURSE}</s>` : ''}${hits && !m.boss ? `<b>${Array.from({ length: need }, (_, n) => `<u class="${n < hits ? 'on' : ''}"></u>`).join('')}</b>` : ''}${hits && m.boss ? `<b class="hp"><u style="width:${100 - (hits / need) * 100}%"></u></b>` : ''}${hits && m.rare ? `<em><q style="animation-duration:${ruleOf(m).ms}ms;animation-delay:-${spent}ms"></q></em>` : ''}</div>`,
});

/** 물 위나 큰 찻길에 선 것은 그리지 않는다. 지도가 아직 안 왔으면 모른다(null) */
function badSpot(gl, m) {
  try {
    if (!gl?.isStyleLoaded?.()) return null;
    const p = gl.project([m.lng, m.lat]);
    const { clientWidth: w, clientHeight: h } = gl.getCanvas();
    if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) return null;
    return gl.queryRenderedFeatures([[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]]).some((f) => f.sourceLayer === 'water' || (f.sourceLayer === 'transportation' && /^(motorway|trunk|primary|secondary|rail)/.test(f.properties.class)));
  } catch { return null; }
}

function One({ m, reach, push, from, ride, alone, onCatch, onFar, onMiss }) {
  const [hits, setHits] = useState(0);
  const [hop, setHop] = useState([0, 0]);
  const began = useRef(0);
  const need = ruleOf(m).taps;
  const near = !ride && m.m <= reach;
  const at = [push[0] + hop[0], push[1] + hop[1]];
  const look = useMemo(() => icon(m, hits, need, near, at, ride, hits ? Date.now() - began.current : 0), [m.key, hits, near, ride, at[0], at[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = hits >= need;
  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => { onCatch(m); if (m.boss) { setHits(0); setHop([0, 0]); } }, 420);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  // 희귀는 시간 안에 못 잡으면 도망친다
  const racing = m.rare && hits > 0 && !done;
  useEffect(() => {
    if (!racing) return undefined;
    const t = setTimeout(() => { setHits(0); setHop([0, 0]); onMiss(m); }, ruleOf(m).ms);
    return () => clearTimeout(t);
  }, [racing]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = () => {
    if (!near || (m.boss && !m.solo && alone)) { onFar(m); return; }
    if (done) return;
    if (!hits) began.current = Date.now();
    setHits(hits + 1);
    // 두 번 누를 때마다 다른 쪽으로 폴짝 뛴다
    if (m.rare && (m.boss ? hits % 5 === 4 : hits % 2) && hits + 1 < need) {
      // 내 얼굴 뒤로 숨으면 얼굴이 눌리므로, 얼굴에서 떨어진 자리만 고른다
      const first = Math.random() * 6.28;
      const spots = Array.from({ length: 12 }, (_, i) => [Math.round(Math.cos(first + i * 0.524) * 50), Math.round(Math.sin(first + i * 0.524) * 44)]);
      const free = spots.filter(([x, y]) => Math.hypot(from[0] + push[0] + x, from[1] + push[1] + y) > 64 && Math.hypot(x - hop[0], y - hop[1]) > 40);
      setHop(free[0] || [0, 0]);
    }
  };
  return <Marker position={[m.lat, m.lng]} icon={look} title={`${m.name}${near ? `, ${need}번 누르면 잡습니다` : ''}`} alt={m.name} zIndexOffset={racing ? 1200 : near ? 450 : -300} eventHandlers={{ click: tap }} />;
}

/** 내 둘레에 나온 몬스터. 가까이 볼 때만 그린다 */
export default function Monsters({ me, now, cups, got, ride, alone, glRef, onCatch, onFar, onMiss }) {
  const map = useMap();
  const [, redraw] = useState(0);
  const [bad] = useState(() => new Map());
  useEffect(() => {
    const on = () => redraw((n) => n + 1);
    map.on('zoomend moveend', on);
    return () => map.off('zoomend moveend', on);
  }, [map]);
  // 잡으려고 빠르게 누르는 것을 지도가 '두 번 눌러 확대'로 알아듣지 않게, 잡을 수 있는 동안에는 그것을 끈다. 두 손가락 확대는 그대로다
  const all = () => [...(cups ? cupsAround(me, now) : []), ...lineUp(me, now)]; // 컵은 귀하니 먼저 자리를 잡는다
  const hunt = !ride && map.getZoom() >= 14.75 && all().some((m) => m.m <= reachOf(m, now) && !got.includes(m.key) && !isLost(m.key));
  useEffect(() => {
    if (!hunt) return undefined;
    map.doubleClickZoom.disable();
    return () => { map.doubleClickZoom.enable(); };
  }, [map, hunt]);
  const close = map.getZoom() >= 14.75;
  if (!close && !(cups && map.getZoom() >= 12)) return null; // 컵은 멀리서도 보인다
  const mine = map.latLngToLayerPoint([me.lat, me.lng]);
  // 가까운 것부터 자리를 잡고, 겹치는 먼 것은 그리지 않는다. 확대하면 나온다
  const placed = [];
  let plain = 0;
  return (close ? all() : cupsAround(me, now)).filter((m) => {
    if (got.includes(m.key) || isLost(m.key)) return false;
    const spot = m.cup ? `${m.key}.${m.i}` : m.key;
    if (close && bad.get(spot) == null) { const b = badSpot(glRef.current, m); if (b != null) bad.set(spot, b); }
    if (bad.get(spot)) { if (m.cup) { skipCup(m.key, m.i); setTimeout(() => redraw((n) => n + 1)); } return false; }
    const p = map.latLngToLayerPoint([m.lat, m.lng]);
    if (m.yang && !ride && m.m <= reachOf(m, now)) { if (placed.some((q) => q.distanceTo(p) < 24)) return false; } // 잡을 수 있는 양은 얼굴에 가려도 옆으로 비켜 그린다
    else if (!m.cup && (ride || m.m > REACH_NEAR) && (p.distanceTo(mine) < 54 || placed.some((q) => q.distanceTo(p) < 46))) return false;
    if (!m.cup && ++plain > (cozyHour(now) ? 14 : MOST)) return false;
    placed.push(p);
    return true;
  }).map((m) => {
    // 내 얼굴에 가려 누를 수 없는 것은 옆으로 비켜 그린다
    const p = map.latLngToLayerPoint([m.lat, m.lng]).subtract(mine);
    const d = Math.hypot(p.x, p.y);
    const gap = m.boss ? 70 : 54;
    const push = ride || d >= gap ? [0, 0] : d < 1 ? [gap, 0] : [Math.round((p.x / d) * (gap - d)), Math.round((p.y / d) * (gap - d))];
    return <One key={m.key} reach={reachOf(m, now)} m={m} push={push} from={[p.x, p.y]} ride={ride} alone={alone} onCatch={onCatch} onFar={onFar} onMiss={onMiss} />;
  });
}
