import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import { cleanName, spotsNow } from '../services/names.js';

/**
 * 장소 등록의 첫 단계: 핀은 화면 가운데에 멈춰 있고 지도를 밀어 맞춘다.
 * 지도 아무 데나 누르면 그리로 가고, 가게·건물 이름을 누르면 이름까지 함께 고른다.
 */
export default function SpotPicker({ draft, offsetY, glRef, onSpot }) {
  const map = useMap();
  const live = useRef({});
  live.current = { draft, offsetY, onSpot };
  const picked = useRef(null); // 이름을 눌러 고른 자리. 거기서 벗어나면 이름도 놓는다

  const mid = () => { const s = map.getSize(); return L.point(s.x / 2, (s.y - live.current.offsetY) / 2 + 40); };

  /** 핀 둘레의 가게·건물 이름 */
  const around = (at) => {
    const gl = glRef.current;
    const seen = new Map();
    const add = (name, lat, lng) => {
      const n = cleanName(name);
      const d = map.distance(at, [lat, lng]);
      if (n && d <= 90 && !(seen.get(n)?.d <= d)) seen.set(n, { name: n, lat, lng, d });
    };
    try {
      for (const f of gl?.querySourceFeatures('omt', { sourceLayer: 'poi' }) || []) if (f.geometry.type === 'Point') add(f.properties['name:ko'] || f.properties.name, f.geometry.coordinates[1], f.geometry.coordinates[0]);
    } catch { /* 지도가 아직 다 안 왔다 */ }
    for (const s of spotsNow()) if (Math.abs(s.lat - at.lat) < 0.001 && Math.abs(s.lng - at.lng) < 0.0013) add(s.name, s.lat, s.lng);
    return [...seen.values()].sort((a, b) => a.d - b.d).slice(0, 6);
  };

  const timer = useRef(0);
  const tell = () => {
    const c = map.containerPointToLatLng(mid());
    const p = picked.current;
    if (p && map.distance(c, [p.lat, p.lng]) > 15) picked.current = null;
    const at = picked.current || { lat: c.lat, lng: c.lng };
    const say = () => live.current.onSpot({ lat: at.lat, lng: at.lng, near: around(at), ...(picked.current && { name: picked.current.name }) });
    say();
    // 새로 넘어간 자리의 이름은 조금 늦게 온다
    clearTimeout(timer.current);
    timer.current = setTimeout(say, 900);
  };
  const goTo = (lat, lng) => map.panBy(map.latLngToContainerPoint([lat, lng]).subtract(mid()), { animate: true, duration: 0.35 });

  useMapEvents({
    moveend: tell,
    click: (e) => {
      const gl = glRef.current;
      picked.current = null;
      try {
        const { x, y } = e.containerPoint;
        // 지도 그림은 화면보다 조금 넓게 그려지므로 좌표로 바꿔 찾는다
        const q = gl.project([e.latlng.lng, e.latlng.lat]);
        const f = gl.queryRenderedFeatures([[q.x - 22, q.y - 16], [q.x + 22, q.y + 16]]).find((i) => (/^(poi|spots)/.test(i.layer.id)) && i.geometry.type === 'Point');
        const name = f && cleanName(f.properties['name:ko'] || f.properties.name);
        if (name) {
          const [lng, lat] = f.geometry.coordinates;
          picked.current = { name: name.slice(0, 20), lat, lng };
          if (map.latLngToContainerPoint([lat, lng]).distanceTo(mid()) < 2) tell(); else goTo(lat, lng);
          return;
        }
        if (L.point(x, y).distanceTo(mid()) < 2) return;
      } catch { /* 기본 그림 지도에는 이름 정보가 없다 */ }
      goTo(e.latlng.lat, e.latlng.lng);
    },
  });

  // 아래 창 높이가 바뀌어도 고른 자리는 그대로 핀 아래에 둔다
  useEffect(() => {
    const d = live.current.draft;
    const s = map.getSize();
    const zoom = Math.max(map.getZoom(), 17);
    map.setView(map.unproject(map.project([d.lat, d.lng], zoom).add([0, s.y / 2 - mid().y]), zoom), zoom, { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offsetY]);
  // 이름 단추나 '내 위치'를 눌러 자리를 옮길 때
  useEffect(() => {
    if (!draft.jump) return;
    picked.current = draft.jump.name ? draft.jump : null;
    if (map.latLngToContainerPoint([draft.jump.lat, draft.jump.lng]).distanceTo(mid()) < 1) tell(); else goTo(draft.jump.lat, draft.jump.lng);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.jump]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return null;
}
