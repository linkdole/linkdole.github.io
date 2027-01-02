import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import { startCompass, turn } from '../services/compass.js';

// 달릴 때의 지도 크기. 달리면서 두 손가락으로 바꾼 크기를 폰이 기억한다. 너무 멀리 본 것은 잠깐 둘러본 것으로 친다
const [CRUISE, CRUISE_KEY] = [17, 'kkiri.cruise'];
export const keepCruise = (zoom) => { if (zoom >= 16) try { localStorage.setItem(CRUISE_KEY, String(Math.min(18.5, zoom))); } catch { /* 기억하지 못해도 된다 */ } };
export function cruiseZoom() { try { const z = Number(localStorage.getItem(CRUISE_KEY)); return z >= 16 && z <= 18.5 ? z : CRUISE; } catch { return CRUISE; } }

/**
 * 내 위치 단추의 동작.  aim: 'off' | 'me'(따라가기) | 'compass'(보는 방향이 위로 오게 지도를 돌린다)
 * 지도 상자를 내 자리를 가운데 둔 큰 정사각형으로 바꿔 통째로 돌리고, 얼굴·글씨는 CSS 의 --spin 으로 되돌려 바로 세운다.
 */
export default function Compass({ aim, me, cruise, chase, chaseId, offsetY, setAim, toast, glRef }) {
  const map = useMap();
  const live = useRef({});
  const on = aim === 'compass';
  live.current = { me, offsetY, setAim, toast, compass: on };

  useMapEvents({ dragstart: () => aim === 'me' && setAim('off') });

  // 따라가기: 내 얼굴이 늘 같은 자리에 있도록 지도를 얼굴과 같은 빠르기로 민다
  // chase: 상세 창을 열어 둔 가족. 움직이면 그 사람을 따라간다
  const go = useRef({ at: 0, key: '' });
  const goal = chase || (aim !== 'off' ? me : null);
  const who = chase ? chaseId : 'me';
  useEffect(() => {
    const key = goal ? `${goal.lat},${goal.lng}` : '';
    const was = go.current;
    const t = performance.now();
    if (!key || key === was.key) { if (!key) was.key = ''; return undefined; }
    go.current = { at: t, key, who };
    if (!was.key || was.who !== who) return undefined;   // 막 켰을 때는 화면이 이미 그리로 가고 있다
    const follow = (quick) => {
    const size = map.getSize();
    const mid = on ? size.divideBy(2) : L.point(size.x / 2, (size.y - offsetY) / 2 + 40);
    const off = map.latLngToContainerPoint([goal.lat, goal.lng]).subtract(mid);
    if (off.distanceTo([0, 0]) < 1) return;
    if (off.distanceTo([0, 0]) > size.x) { map.panBy(off, { animate: false }); return; }
    // 얼굴이 미끄러지는 시간(LeafletMap 의 glide)과 같아야 한다. 오래 서 있다 출발할 때 지도만 천천히 오면 얼굴이 앞서 나간다
    const gap = (t - was.at) / 1000;
    const sec = gap > 25 ? 1.1 : Math.min(14, Math.max(1.1, goal.status === 'still' ? Math.min(gap, 2.5) : gap * 1.08));
    map.panBy(off, { animate: true, duration: quick ? 0.6 : sec, easeLinearity: 1, noMoveStart: true });
    };
    // 그 사람에게 날아가는 중에 새 위치가 오면, 다 간 뒤에 마저 맞춘다
    const wait = (map.flying || 0) - t;
    if (wait <= 0) { follow(false); return undefined; }
    const later = setTimeout(() => follow(true), wait);
    return () => clearTimeout(later);
  }, [goal?.lat, goal?.lng, who, on, map, goal, offsetY]);

  // 차로 달리며 나를 따라가기 시작하면 길이 잘 보이는 크기로 맞춘다. 그 뒤에 손으로 바꾼 크기는 그대로 둔다
  const cruising = Boolean(cruise && !chase && aim !== 'off');
  useEffect(() => {
    if (!cruising) return undefined;
    const t = setTimeout(() => {
      const { me: at, offsetY: low, compass } = live.current;
      const size = cruiseZoom();
      if (!at || Math.abs(map.getZoom() - size) < 0.1) return;
      if (compass) { map.setView([at.lat, at.lng], size, { animate: true }); return; }
      map.flying = performance.now() + 1000;
      map.flyTo(map.unproject(map.project([at.lat, at.lng], size).add([0, low / 2 - 40]), size), size, { duration: 0.9 });
    }, Math.max(0, (map.flying || 0) - performance.now()) + 50);
    return () => clearTimeout(t);
  }, [cruising, map]);
  // 달리는 동안 손가락으로 바꾼 크기만 기억한다. 지도가 스스로 바꾼 크기는 아니다
  useEffect(() => {
    if (!cruise || chase) return undefined;
    const box = map.getContainer();
    let pinched = false;
    const touch = (e) => { if (e.touches.length > 1) pinched = true; };
    const end = () => { if (pinched) keepCruise(map.getZoom()); pinched = false; };
    box.addEventListener('touchstart', touch, { passive: true });
    map.on('zoomend', end);
    return () => { box.removeEventListener('touchstart', touch); map.off('zoomend', end); };
  }, [cruise, Boolean(chase), map]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!on) return undefined;
    const box = map.getContainer();
    const frame = box.parentElement;
    const gl = () => glRef.current;
    let gone = false;
    let sensor = null;
    let want = null;
    let now = 0;
    let raf = 0;
    let ready = false;
    let mid = { x: 0, y: 0 };

    const place = () => {
      const [w, h] = [frame.clientWidth, frame.clientHeight];
      mid = { x: w / 2, y: (h - live.current.offsetY) / 2 + 40 };
      const r = Math.ceil(Math.hypot(w / 2, Math.max(mid.y, h - mid.y)));
      Object.assign(box.style, { position: 'absolute', width: `${2 * r}px`, height: `${2 * r}px`, left: `${mid.x - r}px`, top: `${mid.y - r}px` });
      map.invalidateSize({ animate: false, pan: false });
      const p = live.current.me;
      if (p) map.setView([p.lat, p.lng], map.getZoom(), { animate: false });
    };
    const paint = () => {
      frame.style.setProperty('--spin', `${now.toFixed(2)}deg`);
      gl()?.setBearing(now);
    };
    let at = 0;
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      if (want == null || t - at < 30) return;   // 초당 30번이면 충분하다
      at = t;
      const d = turn(now, want);
      if (Math.abs(d) < 0.4) return;
      now += d * 0.22;
      paint();
    };

    // 돌아간 지도에서도 누른 자리를 맞게 찾는다
    const point = map.mouseEventToContainerPoint;
    const spun = (e) => {
      const f = frame.getBoundingClientRect();
      const [dx, dy, a] = [e.clientX - f.left - mid.x, e.clientY - f.top - mid.y, now * Math.PI / 180];
      const s = map.getSize();
      return L.point(s.x / 2 + dx * Math.cos(a) - dy * Math.sin(a), s.y / 2 + dx * Math.sin(a) + dy * Math.cos(a));
    };
    const kept = {};
    // 한 손가락으로 지도를 밀면 나침반을 끈다 (두 손가락 확대는 그대로)
    let from = null;
    const down = (e) => { from = e.isPrimary ? [e.clientX, e.clientY] : null; };
    const move = (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 14) { from = null; live.current.setAim('off'); } };
    const up = () => { from = null; };
    const ro = new ResizeObserver(() => ready && place());

    const begin = () => {
      ready = true;
      frame.classList.add('spinning');
      map.mouseEventToContainerPoint = spun;
      for (const k of ['touchZoom', 'doubleClickZoom', 'scrollWheelZoom']) { kept[k] = map.options[k]; map.options[k] = 'center'; }
      map.dragging.disable();
      gl()?.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));   // 넓게 그리는 동안만 조금 낮춘다
      place();
      now = want ?? 0;
      paint();
      raf = requestAnimationFrame(tick);
      ro.observe(frame);
      frame.addEventListener('pointerdown', down, true);
      frame.addEventListener('pointermove', move, true);
      window.addEventListener('pointerup', up);
    };

    startCompass((h) => { want = h; }, live.current.me).then((s) => {
      if (gone) { s.stop(); return; }
      sensor = s;
      if (s.state === 'ok') { begin(); return; }
      live.current.setAim('me');
      live.current.toast?.(s.state === 'denied' ? '나침반을 쓰려면 동작 및 방향 접근을 허용해 주세요' : '이 기기에는 나침반이 없습니다');
    });

    return () => {
      gone = true;
      sensor?.stop();
      cancelAnimationFrame(raf);
      ro.disconnect();
      if (!ready) return;
      window.removeEventListener('pointerup', up);
      // 나침반을 켠 채 다른 화면으로 가면 지도가 먼저 지워져 있다. 되돌릴 지도가 없으므로 여기서 끝낸다
      if (!map._mapPane) return;
      frame.removeEventListener('pointerdown', down, true);
      frame.removeEventListener('pointermove', move, true);
      map.mouseEventToContainerPoint = point;
      Object.assign(map.options, kept);
      map.dragging.enable();
      frame.classList.remove('spinning');
      frame.style.removeProperty('--spin');
      const c = map.getCenter();
      Object.assign(box.style, { position: 'relative', width: '', height: '', left: '', top: '' });
      map.invalidateSize({ animate: false, pan: false });
      const g = gl();
      g?.setBearing(0);
      g?.setPixelRatio(window.devicePixelRatio || 1);
      const s = map.getSize();
      map.setView(map.unproject(map.project(c).add([s.x / 2 - mid.x, s.y / 2 - mid.y])), map.getZoom(), { animate: false });
    };
  }, [on, map, glRef]);
  return null;
}
