import L from 'leaflet';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, Polygon, Polyline, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_CENTER, isStale, placeSrc } from '../config.js';
import { emojiSrc, isPicture } from '../emoji.js';
import { kindOf, landColor } from '../mapStyle.js';
import { distanceM, splitByGap } from '../services/geo.js';
import { cellRing, outline } from '../services/hexGrid.js';
import { fastParts } from '../services/insights.js';
import { rideGroups } from '../services/rides.js';
import { leadOf } from '../services/stopped.js';
import { STATUS } from '../services/motion.js';
import { useRoads } from '../hooks/useRoads.js';
import RoadSigns from './RoadSigns.jsx';
import { camerasIn, noteRed, onCameras, overLimit, roadLimit, zoneNow } from '../services/roadLimit.js';
import { ago } from '../services/time.js';
import { rollSpeed, showOver } from '../services/speedRoll.js';
import { readSticker } from '../services/sticker.js';
import { SHOPS } from '../shops.js';
import { pickTrail, trailHtml } from '../services/trail.js';
import { MAP_ICONS } from '../mapIcons.data.js';
import { asPin, FIXED, pinIcon } from '../services/pins.js';
import { loadSections, useSectionsIn } from '../services/section.js';
import { poiAt } from '../services/poi.js';
import BaseMap from './BaseMap.jsx';
import Compass from './Compass.jsx';
import { activeMood } from './Mood.jsx';
import Monsters from './Monsters.jsx';
import { carHtml, carOf, carUp, inCars, sharedCar } from '../services/cars.js';
import SatLayer from './SatLayer.jsx';
import SpotPicker from './SpotPicker.jsx';
import { isPhoto } from './ui.jsx';

// 닉네임·장소 이름·한마디는 다른 사람이 쓴 글이므로 지도 HTML 에 넣기 전에 반드시 바꾼다
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#6a626f');

/** 지도 HTML 용 이모티콘 */
const building = (kind) => `<img class="building" src="${placeSrc(kind)}" alt="">`;
const em = (e) => (emojiSrc(e) ? `<img class="em${isPicture(e) ? ' pic' : ''}" src="${emojiSrc(e)}" alt="">` : esc(e));

const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const FACE = 58;

const faceOf = (m) => (isPhoto(m.photo) ? `<img src="${m.photo}" alt="">` : em(m.emoji));

/** stack: 멀리서 볼 때 이 얼굴 뒤에 겹쳐 둔 사람들 */
function MemberMarker({ me, trail, car, stack, ride, far, member, loc, stale, selected, near, sos, bubble, mood, shift, snap, onSelect, onSign }) {
  const moving = !stale && loc.status !== 'still';
  // 이름과 머문 시간은 얼굴을 누르면 나온다. 지도에는 움직일 때의 속도만 큼직하게 붙인다
  const speed = !far && moving ? '<div class="pin-speed"><b></b><i>KM/H</i><em></em></div>' : '';
  const low = loc.battery != null && loc.battery <= 20 && !loc.charging;
  const battery = loc.battery == null || stack || (speed && !low) ? '' : `<div class="pin-battery ${low ? 'low' : ''}">${loc.charging ? em('⚡') : ''}${Number(loc.battery)}%</div>`;
  const label = stack ? `${member.nickname} 외 ${stack.length}명${ride ? ', 함께 이동 중' : '. 누르면 펼쳐집니다'}` : `${member.nickname}, ${sos ? 'SOS, ' : ''}${stale ? '연결 끊김' : STATUS[loc.status]?.label}`;
  const face = faceOf(member);
  const behind = stack ? stack.slice(0, 2).map((m, i) => `<div class="pin-face behind" style="--c:${safeColor(m.color)};--i:${i + 1}">${faceOf(m)}</div>`).reverse().join('') : '';
  const beam = moving && (!stack || ride) && Number.isFinite(loc.heading) ? car && loc.status !== 'vehicle' ? '<div class="pin-nose"></div>' : speed && loc.status === 'vehicle' ? `${trailHtml(trail)}<div class="pin-nose"></div>` : '<div class="pin-beam"></div>' : '';
  const sticker = readSticker(bubble?.text);
  const big = Boolean(sticker);
  const said = sticker ? `${em(sticker.emoji)}${sticker.count > 1 ? `<b>×${sticker.count}</b>` : ''}` : bubble ? `${esc(bubble.text)}${bubble.late ? ` <small>${bubble.late}</small>` : ''}` : mood ? `${em(mood.emoji)} ${esc(mood.label)}` : '';
  // 얼굴 한가운데가 실제 자리에 오게 그린다. 위로 띄우면 차가 도로 옆 밭에 있는 것처럼 보인다
  const ay = FACE / 2;
  const html = `<div class="pin ${stale ? 'stale' : ''} ${selected ? 'selected' : ''} ${sos ? 'sos' : ''} ${speed ? 'moving' : ''} ${car ? 'car' : ''}" style="--c:${safeColor(member.color)};--ax:${FACE / 2 - shift}px;--ay:${ay}px${car ? `;--up:${carUp(car)}px` : ''}">${me ? '<div class="pin-look"></div>' : ''}${bubble ? '<div class="pin-glow"></div>' : ''}${beam}${said ? `<div class="pin-bubble ${big ? `big${isPicture(sticker.emoji) ? ' pic-big' : ''}` : bubble ? '' : 'mood'}">${said}</div>` : ''}<div class="pin-body">${car ? carHtml(car, [member, ...(stack || [])].map((m) => ({ color: safeColor(m.color), html: faceOf(m) }))) : `${behind}<div class="pin-face">${face}</div>`}</div>${stack && !(car && stack.length < 4) ? `<b class="pin-count">${stack.length + 1}</b>` : ''}${battery}${speed}</div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [FACE, FACE], iconAnchor: [FACE / 2 - shift, ay] }), [html, shift, ay]);

  // 위치가 바뀌면 순간 이동하지 않고 미끄러지듯 따라간다
  const ref = useRef(null);
  // 속도와 방향은 자주 바뀌므로 얼굴을 새로 그리지 않고 그 부분만 바꾼다. (얼굴이 그려진 다음이어야 하므로 useEffect)
  const shownKmh = useRef(0);
  const heading = Number.isFinite(loc.heading) ? Number(loc.heading) : 0;
  // 차는 화면에서 가는 쪽을 본다. 거의 위아래로 갈 때는 보던 쪽 그대로 둔다
  const west = useRef(false);
  const lookTo = useCallback((x) => {
    if (Math.abs(x) > 0.2) west.current = x < 0;
    ref.current?.getElement()?.firstChild?.classList.toggle('west', west.current);
  }, []);
  // 위에서 본 차가 보는 쪽. 359도에서 1도로 갈 때 한 바퀴 돌지 않게 가까운 쪽으로 이어 더하고, 서면 보던 쪽 그대로 둔다
  const facing = useRef(0);
  const turnTo = useCallback((deg) => {
    if (Number.isFinite(deg)) facing.current += ((((deg - facing.current) % 360) + 540) % 360) - 180;
    ref.current?.getElement()?.firstChild?.style.setProperty('--car', `${Math.round(facing.current)}deg`);
  }, []);
  useEffect(() => {
    const pin = ref.current?.getElement()?.firstChild;
    if (!pin) return;
    turnTo(loc.heading === null ? NaN : Number(loc.heading));
    pin.style.setProperty('--h', `${heading}deg`);
    lookTo(car && Number.isFinite(loc.heading) ? Math.sin(((heading - (parseFloat(getComputedStyle(pin).getPropertyValue('--spin')) || 0)) * Math.PI) / 180) : 0);
  }, [icon, heading, car, lookTo, turnTo, loc.heading]);
  useEffect(() => {
    const box = ref.current?.getElement()?.querySelector('.pin-speed');
    if (!box) { shownKmh.current = 0; return undefined; }
    return rollSpeed(box, shownKmh, Math.round(loc.speedKmh));
  }, [icon, loc.speedKmh]);
  // 제한 속도를 넘었는지. 도로 자료가 없는 길에서는 아무것도 하지 않는다
  const over = useRef(null);
  const wasOver = useRef(false);
  useEffect(() => {
    const box = ref.current?.getElement()?.querySelector('.pin-speed');
    if (!box) { over.current = null; wasOver.current = false; return; }
    const road = roadLimit(loc);
    over.current = overLimit(over.current, road && (road.sure ? road.limit : 0), loc.speedKmh, loc.updatedAt);
    if (wasOver.current) box.dataset.over = '1'; // 얼굴을 새로 그린 것뿐이면 다시 튀지 않는다
    showOver(box, over.current, zoneNow(loc, road));
    wasOver.current = Boolean(over.current?.over);
    if (wasOver.current) noteRed(member.id, loc);
  }, [icon, loc, member.id]);
  const [initial] = useState([loc.lat, loc.lng]);
  const last = useRef(initial);
  const at = useRef(0);
  const run = useRef(null);
  // 화면 좌표가 아니라 위도·경도를 조금씩 옮긴다. 그래야 미끄러지는 동안 지도가 멀리 옮겨 가도 얼굴이 제자리에 있다
  const glide = useCallback((sec) => {
    cancelAnimationFrame(run.current?.raf);
    const pin = ref.current;
    if (!pin) return;
    const [to, from] = [last.current, pin.getLatLng()];
    if (!sec) { run.current = null; pin.setLatLng(to); return; }
    const job = { raf: 0 };
    run.current = job;
    const began = performance.now();
    let drawn = 0;
    const step = (t) => {
      job.raf = requestAnimationFrame(step);
      if (t - drawn < 30 || pin._map?._animatingZoom) return;
      drawn = t;
      const k = Math.min(1, Math.max(0, (t - began) / 1000 / sec));
      pin.setLatLng([from.lat + (to[0] - from.lat) * k, from.lng + (to[1] - from.lng) * k]);
      if (k === 1) { cancelAnimationFrame(job.raf); run.current = null; }
    };
    job.raf = requestAnimationFrame(step);
  }, []);
  useLayoutEffect(() => {
    if (!ref.current || (last.current[0] === loc.lat && last.current[1] === loc.lng)) return;
    if (car && !Number.isFinite(loc.heading)) { // 지난 경로 재생에는 방향이 없다
      const [dy, dx] = [loc.lat - last.current[0], (loc.lng - last.current[1]) * 0.83];
      if (snap || Math.hypot(dx, dy) * 111_195 > 15) { lookTo(dx / (Math.hypot(dx, dy) || 1)); turnTo((Math.atan2(dx, dy) * 180) / Math.PI); } // 신호에 서서 몇 m 흔들리는 것에는 돌아보지 않는다
    }
    last.current = [loc.lat, loc.lng];
    // 다음 위치가 올 때쯤 도착하도록 미끄러진다. 그래야 멈췄다 뛰지 않고 이어서 간다
    const t = performance.now();
    const gap = (t - at.current) / 1000;
    at.current = t;
    const far0 = ref.current.getLatLng().distanceTo(last.current);
    const jump = snap || far0 > 3000 || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    glide(jump ? 0 : gap > 25 ? 1.1 : Math.min(14, Math.max(1.1, loc.status === 'still' ? Math.min(gap, 2.5) : gap * 1.08)));
  }, [loc.lat, loc.lng, loc.status, loc.heading, car, lookTo, turnTo, snap, glide]);
  // 고른 사람은 지도가 가는 자리(가장 새 위치)에 바로 가 있게 한다
  useEffect(() => { if ((selected || near) && run.current) glide(0.5); }, [selected, near, glide]);
  useEffect(() => () => cancelAnimationFrame(run.current?.raf), []);
  return <Marker ref={ref} position={initial} icon={icon} title={label} alt={label} zIndexOffset={sos ? 1500 : selected ? 1000 : 500} eventHandlers={{ click: (e) => (onSign && e.originalEvent?.target?.closest?.('.pin-speed:not([data-zone]) em') ? onSign() : onSelect()) }} />;
}

const FAR = 12.5; // 이보다 멀리서 보면 옆으로 펼치지 않는다. 1cm 가 수십 km 라 엉뚱한 곳에 있는 것처럼 보인다

/** 확대 단계. useMapEvents 는 그릴 때마다 다시 걸려서, 지도가 한 번에 멀리 뛰면 그 틈에 신호를 놓친다 */
function useZoom(map) {
  const [zoom, setZoom] = useState(map.getZoom());
  useEffect(() => {
    const on = () => setZoom(map.getZoom());
    on();
    map.on('zoomend', on);
    return () => map.off('zoomend', on);
  }, [map]);
  return zoom;
}

/** 같은 곳에 모인 가족은 확대해도 그 자리에 겹쳐 두고 인원수를 붙인다. 누르면(opened) 옆으로 펼쳐 한 사람을 고를 수 있다 */
function useLayout(members, locations, rides, rank, opened) {
  const map = useMap();
  const zoom = useZoom(map);
  const far = zoom < FAR;
  useEffect(() => { const box = map.getContainer().parentElement.classList; box.toggle('map-far', far); box.toggle('map-wide', zoom < 9.5); }, [map, far, zoom]);
  return useMemo(() => {
    // 한 차에 탄 사람들은 배율과 상관없이 한 얼굴로 묶는다. 자리는 그중 가장 새것(대개 내 폰)
    const riding = new Set(rides.flat());
    const fan = (list, ride) => {
      const step = Math.min(60, 330 / list.length);   // 얼굴끼리 맞닿는 간격. 많이 모이면 화면 폭에 맞춰 좁힌다
      return list.map((m, i) => ({ m, far, shift: Math.round((i - (list.length - 1) / 2) * step), stack: null, ride }));
    };
    const put = ([m, ...rest], ride) => (rest.length && [m, ...rest].some((x) => opened.includes(x.id)) ? fan([m, ...rest], ride) : [{ m, far, shift: 0, stack: rest.length ? rest : null, ride }]);
    const cars = rides.flatMap((ids) => {
      const list = members.filter((m) => ids.includes(m.id)).sort((a, b) => rank(b) - rank(a));
      const best = leadOf(list.map((m) => locations[m.id]));
      return put(list, best);
    });
    const groups = [];
    for (const m of members.filter((x) => !riding.has(x.id)).sort((a, b) => rank(b) - rank(a))) {
      const p = map.project([locations[m.id].lat, locations[m.id].lng], zoom);
      const near = groups.find((g) => g.p.distanceTo(p) < (far ? 52 : 44));
      if (near) near.list.push(m);
      else groups.push({ p, list: [m] });
    }
    return cars.concat(groups.flatMap(({ list }) => put(list)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, zoom, far, members, locations, rides, rank, opened]);
}

function Members({ homes, meId, members, locations, now, selectedId, nearId, sosIds, bubbles, offsetY, onSelect, onSign }) {
  const map = useMap();
  const shown = members.filter((m) => locations[m.id]);
  // 겹칠 때 맨 앞에 올 사람: SOS, 방금 말한 사람, 고른 사람, 나, 연결된 사람 순서
  const rank = (m) => (sosIds.includes(m.id) ? 16 : 0) + (bubbles[m.id] ? 8 : 0) + ((selectedId || nearId) === m.id ? 4 : 0) + (m.id === meId ? 2 : 0) + (isStale(locations[m.id], now) ? 0 : 1);
  const before = useRef([]);
  const rides = useMemo(() => rideGroups(locations, now, before.current), [locations, now]);
  useEffect(() => { before.current = rides; }, [rides]);
  const rode = useRef({});
  const driving = useMemo(() => inCars(rode.current, locations, now), [locations, now]);
  useEffect(() => { rode.current = driving; }, [driving]);
  // 펼쳐 둔 묶음. 한 사람을 고르거나 지도를 누르거나 8초가 지나면 다시 모인다
  const [opened, setOpened] = useState([]);
  useMapEvents({ click: () => setOpened([]) });
  useEffect(() => {
    if (!opened.length) return undefined;
    const t = setTimeout(() => setOpened([]), 8000);
    return () => clearTimeout(t);
  }, [opened]);
  useEffect(() => { setOpened([]); }, [selectedId]);
  const open = (list, ride) => {
    const [first, ...rest] = list.map((m) => locations[m.id]);
    if (ride || rest.every((p) => distanceM(first, p) < 80)) { setOpened(list.map((m) => m.id)); return; }
    const at = list.map((m) => [locations[m.id].lat, locations[m.id].lng]);
    map.fitBounds(at, { paddingTopLeft: [56, 170], paddingBottomRight: [84, offsetY + 24], maxZoom: 16 });
  };
  return useLayout(shown, locations, rides, rank, opened).map(({ m, far, shift, stack, ride }) => {
    const loc = ride || locations[m.id];
    const stale = isStale(loc, now);
    // 달리는 사람은 차를 탄다. 멀리서 볼 때, 펼쳐서 고를 때, SOS 때는 얼굴 그대로
    const riders = [m, ...((ride && stack) || [])];
    const car = far || (stack && !ride) || (ride && !stack) || !riders.some((x) => driving[x.id]) || riders.some((x) => sosIds.includes(x.id)) ? null : sharedCar(riders);
    return (
      <MemberMarker key={m.id} me={m.id === meId} car={car} trail={pickTrail(m, ride && stack ? stack.length + 1 : 1, homes)} far={far} stack={stack} ride={Boolean(ride)} member={m} loc={loc} stale={stale} shift={shift} selected={selectedId === m.id} near={nearId === m.id}
        sos={sosIds.includes(m.id)} bubble={bubbles[m.id] && { ...bubbles[m.id], late: now - bubbles[m.id].at >= 60_000 ? ago(bubbles[m.id].at, now) : '' }} mood={far ? null : activeMood(m, now)} onSign={onSign && (() => onSign(m.id))} onSelect={() => (stack ? open([m, ...stack], ride) : onSelect?.(m.id))} />
    );
  });
}

/** busy: 그 자리에 가족이 있다. 얼굴이 가운데에 오고 건물 그림은 그 발밑으로 비켜선다 */
function PlaceMarker({ place, faint, busy, onSelect }) {
  const cover = isPhoto(place.cover) ? place.cover : null;
  const html = `<div class="spot ${cover ? 'photo' : ''} ${faint ? 'faint' : ''} ${busy ? 'busy' : ''}">${cover ? `<img src="${cover}" alt="">` : `<span>${building(place.kind)}</span>`}<div class="spot-name">${esc(place.name)}</div></div>`;
  const size = cover ? 46 : 60;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] }), [html, size]);
  return (
    <>
      <Circle center={[place.lat, place.lng]} radius={place.radius} interactive={false} pathOptions={{ stroke: false, fillColor: '#D9691F', fillOpacity: faint ? 0 : 0.12 }} />
      <Marker position={[place.lat, place.lng]} icon={icon} title={place.name} alt={place.name} eventHandlers={{ click: onSelect }} />
    </>
  );
}

/** 하룻밤 잔 곳 */
function NightMarker({ spot, onSelect }) {
  const html = `<div class="slept"><img src="${spot.place ? placeSrc(spot.place.kind) : './places/night.webp'}" alt="">${spot.place ? '<i></i>' : ''}<b>${spot.count}밤</b><div class="spot-name">${esc(spot.name)}</div></div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [64, 64], iconAnchor: [32, 40] }), [html]);
  return <Marker position={[spot.lat, spot.lng]} icon={icon} title={`${spot.name}에서 ${spot.count}밤`} alt={`${spot.name}에서 ${spot.count}밤`} zIndexOffset={spot.count} eventHandlers={{ click: onSelect }} />;
}

/** 멀리서 볼 때 겹치는 자리는 많이 잔 곳 하나로 합치고, 누르면 그 둘레로 다가간다 */
function Nights({ spots, offsetY, onSelect }) {
  const map = useMap();
  const zoom = useZoom(map);
  const shown = useMemo(() => {
    const groups = [];
    for (const g of spots) {
      const p = map.project([g.lat, g.lng], zoom);
      const near = groups.find((x) => x.p.distanceTo(p) < 58);
      if (near) near.list.push(g); else groups.push({ p, list: [g] });
    }
    return groups.map(({ list }) => (list.length === 1 ? list[0] : { ...list[0], list, count: list.reduce((n, g) => n + g.count, 0), name: `${list[0].name} 외 ${list.length - 1}곳` }));
  }, [spots, zoom, map]);
  return shown.map((g) => (
    <NightMarker key={g.id} spot={g} onSelect={() => (g.list ? map.fitBounds(g.list.map((x) => [x.lat, x.lng]), { paddingTopLeft: [56, 170], paddingBottomRight: [84, offsetY + 24], maxZoom: 16 }) : onSelect?.(g))} />
  ));
}

/** 우리 가게. 얼굴과 등록한 장소보다 아래에 그린다 */
const SHOP_ICONS = SHOPS.map((s) => L.divIcon({ html: `<div class="shop"><img src="./shops/${s.icon}.webp" alt=""><span>${esc(s.name)}</span></div>`, className: '', iconSize: [26, 26], iconAnchor: [13 - (s.side || 0), 13] }));
function Shops({ onSelect }) {
  return SHOPS.map((s, i) => <Marker key={s.id} position={[s.lat, s.lng]} icon={SHOP_ICONS[i]} title={s.name} alt={s.name} zIndexOffset={-500} eventHandlers={{ click: () => onSelect?.(s) }} />);
}

/** 단속 카메라. 가까이 볼 때만 그린다. 멀리서는 도시가 카메라로 덮인다 */
const CAM_ICONS = new Map();
const camIcon = (limit) => {
  if (!CAM_ICONS.has(limit)) CAM_ICONS.set(limit, L.divIcon({ html: `<div class="cam"><i></i>${limit || '신호'}</div>`, className: '', iconSize: [40, 20], iconAnchor: [20, 10] }));
  return CAM_ICONS.get(limit);
};
function Cameras() {
  const map = useMap();
  const [list, setList] = useState([]);
  useEffect(() => {
    const draw = () => {
      const b = map.getBounds().pad(0.1);
      setList(map.getZoom() < 14.5 ? [] : camerasIn({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() }).slice(0, 80));
    };
    draw();
    map.on('moveend', draw);
    const off = onCameras(draw);
    return () => { map.off('moveend', draw); off(); };
  }, [map]);
  return list.map((c) => <Marker key={c.id} position={[c.lat, c.lng]} icon={camIcon(c.limit)} interactive={false} keyboard={false} zIndexOffset={-600} />);
}

/** 구간단속 길. 시작점에 제한 속도를 적는다. 가족이 넣은 것은 누를 수 있다 */
const SEC_ICONS = new Map();
const secIcon = (limit) => {
  if (!SEC_ICONS.has(limit)) SEC_ICONS.set(limit, L.divIcon({ html: `<div class="cam sec"><i></i>구간 ${limit}</div>`, className: 'trap-box', iconSize: [72, 44], iconAnchor: [36, 22] }));
  return SEC_ICONS.get(limit);
};
/** 새로 넣는 중인 구간: 시작점, 그다음 이어진 길 */
const FROM_ICON = L.divIcon({ html: '<div class="cam sec"><i></i>시작</div>', className: 'trap-box', iconSize: [72, 44], iconAnchor: [36, 22] });
function NewSection({ from, pts }) {
  return <>{pts && <Polyline positions={pts} interactive={false} pathOptions={{ color: '#fff', weight: 10 }} />}{pts && <Polyline positions={pts} interactive={false} pathOptions={{ color: '#e0191f', weight: 6 }} />}<Marker position={from} icon={FROM_ICON} interactive={false} keyboard={false} zIndexOffset={900} /></>;
}
function Sections({ onSelect }) {
  const map = useMap();
  const [box, setBox] = useState(null);
  useEffect(() => {
    const draw = () => { const b = map.getBounds().pad(0.2); setBox(map.getZoom() < 10.5 ? null : { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() }); };
    loadSections(); draw();
    map.on('moveend', draw);
    return () => map.off('moveend', draw);
  }, [map]);
  const list = useSectionsIn(box);
  const close = map.getZoom() >= 12;
  return list.map((s) => (
    <Fragment key={s.id}>
      <Polyline positions={s.pts} interactive={false} pathOptions={{ color: '#fff', weight: 7, opacity: 0.75 }} />
      <Polyline positions={s.pts} interactive={false} pathOptions={{ color: '#e0191f', weight: 3.5, opacity: 0.9, dashArray: '10 6', lineCap: 'butt' }} />
      {close && <Marker position={s.pts[0]} icon={secIcon(s.limit)} title={`구간단속 시작, 제한 속도 ${s.limit}`} alt="구간단속 시작" interactive={Boolean(s.family && onSelect)} keyboard={Boolean(s.family)} zIndexOffset={-440} eventHandlers={{ click: () => s.family && onSelect?.(s) }} />}
    </Fragment>
  ));
}

/** 가족이 표시한 이동식 단속 자리. 몇 곳 안 되므로 고정식보다 멀리서도 보이고, 누르면 안내가 열린다 */
const TRAP_ICON = L.divIcon({ html: '<div class="trap"><i></i>이동식</div>', className: 'trap-box', iconSize: [64, 44], iconAnchor: [32, 22] });
/** 가족이 넣은 고정식. 경찰 자료의 것과 같은 모양이고, 누를 수 있게 둘레만 넓다 */
const FIXED_ICONS = new Map();
const fixedIcon = (limit = 0) => {
  if (!FIXED_ICONS.has(limit)) FIXED_ICONS.set(limit, L.divIcon({ html: `<div class="cam"><i></i>${limit || '고정'}</div>`, className: 'trap-box', iconSize: [56, 44], iconAnchor: [28, 22] }));
  return FIXED_ICONS.get(limit);
};
function Traps({ list, onSelect }) {
  const map = useMap();
  const zoom = useZoom(map);
  const [, moved] = useState(0);
  useEffect(() => { const on = () => moved((n) => n + 1); map.on('moveend', on); return () => map.off('moveend', on); }, [map]);
  if (zoom < 11) return null;
  // 경찰이 공개한 자리는 도시마다 수백 곳이라, 가까이 볼 때 보이는 만큼만
  const view = map.getBounds().pad(0.1);
  return list.filter((t) => !t.booth || (zoom >= 13.5 && view.contains([t.lat, t.lng]))).map((t) => <Marker key={t.id} position={[t.lat, t.lng]} icon={t.kind === FIXED ? fixedIcon(t.limit) : TRAP_ICON} title={t.name} alt={t.name} zIndexOffset={-450} eventHandlers={{ click: () => onSelect?.(t) }} />);
}

function DraftMarker({ draft, onMove }) {
  const small = asPin(draft);
  const { color, node } = MAP_ICONS[pinIcon(draft.kind, draft.name)];
  const html = small
    ? `<div class="pin-draft"><i style="background:${color}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${node.map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')}</svg></i><span>${esc(draft.name)}</span></div>`
    : `<div class="spot draft"><span>${building(draft.kind)}</span></div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [76, 76], iconAnchor: [38, 38] }), [html]);
  return (
    <>
      {!small && <Circle center={[draft.lat, draft.lng]} radius={draft.radius} interactive={false} pathOptions={{ color: '#D9691F', weight: 3, dashArray: '2 8', fillColor: '#D9691F', fillOpacity: 0.15 }} />}
      <Marker
        position={[draft.lat, draft.lng]}
        icon={icon}
        draggable
        zIndexOffset={2000}
        title="끌어서 위치 조정"
        eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onMove({ lat: p.lat, lng: p.lng }); } }}
      />
    </>
  );
}

/** 비행기 길: 살짝 휜 점선 */
const arc = (a, b) => Array.from({ length: 25 }, (_, i) => {
  const k = i / 24;
  const lift = Math.sin(k * Math.PI) * 0.12;
  return [a.lat + (b.lat - a.lat) * k + Math.abs(b.lng - a.lng) * lift, a.lng + (b.lng - a.lng) * k];
});

/** 경로 재생에서 움직이는 얼굴(비행기 구간은 비행기) */
function Runner({ member, lat, lng, v, plane }) {
  const loc = { lat, lng, speedKmh: v, status: plane || v < 2 ? 'still' : v < 15 ? 'walk' : 'vehicle', battery: null, heading: null };
  // 숫자가 오르내려도 차와 얼굴이 깜박이며 바뀌지 않게 잠깐 이어 준다
  const fast = useRef(-1e9);
  if (v >= 15) fast.current = performance.now();
  const car = !plane && performance.now() - fast.current < 1500 ? carOf(member) : null;
  return <MemberMarker key={plane ? 'air' : 'ground'} car={car} member={plane ? { ...member, photo: null, emoji: '✈️' } : member} loc={loc} snap shift={0} selected />;
}

/** 오늘의 발자취: 흰 테두리를 두른 한 줄 + 출발점 */
function Track({ points: raw, color, items = [] }) {
  const points = useRoads(raw);
  const zoom = useZoom(useMap());
  const w = zoom >= 14 ? 6 : zoom >= 11 ? 4.5 : 3.5; // 멀리서 볼 때 굵으면 지도 글씨를 가린다
  const c = safeColor(color);
  const segs = splitByGap(points, 3 * 3600_000).filter((s) => s.length > 1);
  const air = items.filter((x) => x.type === 'flight').map((x) => arc(x.points[0], x.points[1]));
  if (!segs.length && !air.length) return null;
  const lines = segs.map((s) => s.map((p) => [p.lat, p.lng]));
  const fast = fastParts(points);
  const round = { lineCap: 'round', lineJoin: 'round' };
  return (
    <>
      <Polyline positions={lines} interactive={false} pathOptions={{ color: '#fff', weight: w + 3.5, opacity: 0.95, ...round }} />
      <Polyline positions={lines} interactive={false} pathOptions={{ color: c, weight: w, ...round }} />
      {fast.map((f) => <Polyline key={f.end} positions={f.line.map((p) => [p.lat, p.lng])} interactive={false} pathOptions={{ color: f.color, weight: w, ...round }} />)}
      {air.map((line) => <Polyline key={line[0].join()} positions={line} interactive={false} pathOptions={{ color: '#82578d', weight: 5, dashArray: '2 11', ...round }} />)}
      <CircleMarker center={(lines[0] || air[0])[0]} radius={6} interactive={false} pathOptions={{ color: c, weight: 4, fillColor: '#fff', fillOpacity: 1 }} />
    </>
  );
}

/** 가는 중인 사람과 목적지를 잇는 점선 */
function TripLine({ from, to, color, night }) {
  const line = [[from.lat, from.lng], [to.lat, to.lng]];
  return (
    <>
      <Polyline positions={line} interactive={false} pathOptions={{ color: night ? '#1e1420' : '#fff', weight: 9, opacity: 0.8, lineCap: 'round', dashArray: '1 16' }} />
      <Polyline positions={line} interactive={false} pathOptions={{ color: safeColor(color), weight: 6, lineCap: 'round', dashArray: '1 16' }} />
    </>
  );
}

/** 다녀온 동네: 안쪽 선 없이 한 덩어리로 칠하고 바깥 테두리만 그린다 */
function Scratch({ cells, color, night }) {
  const rings = useMemo(() => cells.map((k) => [cellRing(k)]), [cells]);
  const edge = useMemo(() => outline(cells), [cells]);
  const c = safeColor(color);
  return (
    <>
      <Polygon positions={rings} interactive={false} pathOptions={{ stroke: false, fillColor: c, fillOpacity: night ? 0.5 : 0.45 }} />
      <Polyline positions={edge} interactive={false} pathOptions={{ color: night ? '#F8E7D2' : '#fff', weight: 3, opacity: 0.95, lineCap: 'round' }} />
    </>
  );
}

const PICK = L.divIcon({ html: '<div class="poi-pick"></div>', className: '', iconSize: [34, 34], iconAnchor: [17, 17] });

function Events({ onLongPress, onTap, onDrag, onPoi, glRef }) {
  const map = useMap();
  // contextmenu = 모바일 길게 누르기 / PC 오른쪽 클릭
  useMapEvents({
    contextmenu: (e) => onLongPress?.({ lat: e.latlng.lat, lng: e.latlng.lng }),
    click: (e) => {
      const poi = onPoi && glRef.current && poiAt(glRef.current, e.latlng, kindOf);
      if (poi) onPoi(poi); else onTap?.();
    },
    dragstart: () => onDrag?.(),
  });
  return null;
}

/** focus: { lat, lng, zoom? } 또는 { bounds: [[lat,lng],...] }, key 가 바뀔 때마다 이동. offsetY 는 하단 창에 가려지는 높이 */
let lastLow = 230; // 지난번 지도의 아래 창 높이. 처음 여는 자리를 맞추는 데 쓴다
function Camera({ focus, offsetY, compact, hold, start }) {
  const map = useMap();
  useEffect(() => { if (!compact) lastLow = offsetY; }, [offsetY, compact]);
  useLayoutEffect(() => {
    if (start) map.setView(map.unproject(map.project([start.lat, start.lng], start.zoom).add([0, lastLow / 2 - 40]), start.zoom), start.zoom, { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);
  const first = useRef(true);
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  useEffect(() => {
    // 장소 핀을 맞추는 중에 열린 지도면, 앞서 보던 자리로 옮기지 않는다
    if (!focus || (first.current && (hold || start))) { first.current = false; return; }
    const animate = !first.current && !focus.instant && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    first.current = false;
    if (focus.bounds) {
      const pad = compact ? { padding: [36, 36] } : { paddingTopLeft: [56, 170], paddingBottomRight: [84 + (focus.room || 0), offsetY + 24 + (focus.room || 0)] };
      map.fitBounds(focus.bounds, { ...pad, maxZoom: 16, animate });
      return;
    }
    const zoom = focus.zoom || Math.max(map.getZoom(), focus.near || 15);
    const p = map.unproject(map.project([focus.lat, focus.lng], zoom).add([0, offsetY / 2 - 40]), zoom);
    // 가까운 곳은 폰이 부드럽게 옮겨 주는 방식(CSS)으로, 먼 곳만 날아간다
    const size = map.getSize();
    const away = map.project(p, map.getZoom()).subtract(map.project(map.getCenter(), map.getZoom()));
    if (animate && Math.abs(away.x) < size.x && Math.abs(away.y) < size.y && Math.abs(zoom - map.getZoom()) <= 4) { map.flying = performance.now() + 450; map.setView(p, zoom, { animate: true, duration: 0.4 }); return; }
    if (animate) { map.flying = performance.now() + 1000; map.flyTo(p, zoom, { duration: 0.9 }); }
    else map.setView(p, zoom, { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);
  return null;
}

export default function LeafletMap({
  members = [], locations = {}, places = [], trips = [], track, scratch, sosIds = [], bubbles = {}, runner, draft, focus, selectedId, now = Date.now(), start, signs, mode: light = 'day', sat = false, cams = false, gone, pins, traps = [], onTrap, newSec, mons, onSatFail,
  offsetY = 0, compact = false, onSelectMember, onSign, onSelectPlace, onLongPress, onDraftMove, onTap, onPlaceName, onPoi, pick, nights, onNight, meId, cruise = false, aim = 'off', setAim, chase, aimId, nearId, onSpot, onDrag, toast, className = 'h-full w-full',
}) {
  // 사진 위에서는 밤 지도처럼 밝은 글씨를 쓴다
  const mode = sat ? 'night' : light;
  const glRef = useRef(null);
  return (
    // 낮·밤이 바뀔 때 따라 바뀌도록 색은 바깥 상자에 둔다 (MapContainer 는 처음 값만 쓴다)
    <div className={`${className} map-${mode} ${sat ? 'map-sat' : ''} ${compact ? 'map-compact' : ''}`} style={{ background: landColor(mode) }}>
    <MapContainer center={DEFAULT_CENTER} zoom={14} minZoom={3} zoomSnap={0.25} zoomControl={false} tapHold={IOS} className="h-full w-full" style={{ background: 'none' }}>
      {sat && <SatLayer onFail={onSatFail} />}
      <BaseMap mode={light} sat={sat} offsetY={offsetY} anchor={locations[meId] || Object.values(locations)[0]} onPlaceName={onPlaceName} gone={gone} pins={pins} glRef={glRef} />
      {setAim && <Compass aim={aim} cruise={cruise && (!aimId || aimId === meId)} me={locations[aimId || meId]} chase={chase && locations[chase]} chaseId={chase} offsetY={offsetY} setAim={setAim} toast={toast} glRef={glRef} />}
      <Events onLongPress={onLongPress} onTap={onTap} onDrag={onDrag} onPoi={!draft && !scratch && !nights ? onPoi : null} glRef={glRef} />
      {pick && !pick.icon && <Marker position={[pick.lat, pick.lng]} icon={PICK} interactive={false} zIndexOffset={-400} />}
      {draft?.step === 'spot' && <SpotPicker draft={draft} offsetY={offsetY} glRef={glRef} onSpot={onSpot} />}
      <Camera start={start} hold={draft?.step === 'spot'} focus={focus} offsetY={offsetY} compact={compact} />
      {scratch && <Scratch cells={scratch.cells} color={scratch.color} night={mode === 'night'} />}
      {!compact && !scratch && !nights && draft?.step !== 'spot' && <Shops onSelect={onPoi} />}
      {cams && !compact && !scratch && !nights && draft?.step !== 'spot' && <Cameras />}
      {newSec && <NewSection {...newSec} />}
      {cams && !compact && !scratch && !nights && <Sections onSelect={draft ? null : onTrap} />}
      {cams && !compact && !scratch && !nights && <Traps list={traps} onSelect={draft ? null : onTrap} />}
      <RoadSigns on={signs && !compact && !scratch && !nights} glRef={glRef} />
      {mons && !compact && !scratch && !nights && !draft && locations[meId] && <Monsters me={locations[meId]} now={now} glRef={glRef} {...mons} />}
      {nights && <Nights spots={nights} offsetY={offsetY} onSelect={onNight} />}
      {!nights && places.filter((p) => p.id !== draft?.id).map((p) => <PlaceMarker key={p.id} place={p} faint={Boolean(scratch)} busy={members.some((m) => locations[m.id]?.settled && locations[m.id].place?.id === p.id)} onSelect={() => onSelectPlace?.(p)} />)}
      {track && <Track points={track.points} color={track.color} items={track.items} />}
      {trips.map((t) => <TripLine key={t.member.id} from={locations[t.member.id]} to={t.goal} color={t.member.color} night={mode === 'night'} />)}
      {!nights && <Members homes={places.filter((p) => p.kind === 'home')} offsetY={offsetY} meId={meId} members={members} locations={locations} now={now} selectedId={selectedId} nearId={nearId} sosIds={sosIds} bubbles={bubbles} onSelect={onSelectMember} onSign={onSign} />}
      {runner && <Runner {...runner} />}
      {draft && draft.step !== 'spot' && <DraftMarker draft={draft} onMove={onDraftMove} />}
    </MapContainer>
    {draft?.step === 'spot' && <div className="spot-aim" style={{ top: `calc((100% - ${offsetY}px) / 2 + 40px)` }} aria-hidden="true"><img src={placeSrc(draft.kind)} alt="" /><i /></div>}
    </div>
  );
}
