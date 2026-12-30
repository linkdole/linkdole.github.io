/**
 * 지금 달리는 도로의 제한 속도. 국토교통부 도로 자료를 경찰청 단속 카메라로 고쳐 0.1도 칸으로 잘라 둔 것을 쓴다 (scripts/road_limits.py).
 * 카메라가 확인해 준 길(sure)과 가족이 직접 고친 길에서만 초과를 알린다. 그래도 참고용이고, 실제 표지판이 먼저다.
 * 자료는 kkiri 폴더 밖에 둔다. 안에 두면 앱이 '저절로 업데이트' 때 전국 것을 다 받는다.
 */
import { distanceM } from './geo.js';

export const TILE_BASE = 'https://linkdole.github.io/kkiri-speed/v2/';
const BASE = TILE_BASE;
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const NEAR = 22; // 도로 가운데에서 이만큼 안이어야 그 도로로 본다 (넓은 길의 폭 + GPS 오차)
const TURN = 30; // 가는 방향과 도로 방향이 이보다 벌어지면 다른 길(교차로·고가)이다

/** 첫 줄 = 도로 이름들, 그다음 줄 = '제한속도,확실한지,이름 번호,점들'. 점은 십만분의 1도 단위의 차이값 */
export function readTile(text, x0, y0) {
  const [head, ...rows] = text.split('\n');
  const names = head.split('\t');
  return rows.filter(Boolean).map((line) => {
    const [limit, sure, name, code] = line.split(',');
    const pts = [];
    let [i, x, y] = [0, 0, 0];
    const num = () => {
      let [n, shift] = [0, 1];
      for (;;) {
        const d = DIGITS.indexOf(code[i++]);
        n += (d & 31) * shift;
        shift *= 32;
        if (d < 32) return n % 2 ? -(n + 1) / 2 : n / 2;
      }
    };
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    while (i < code.length) {
      x += num(); y += num();
      const p = { lng: x0 / 10 + x / 1e5, lat: y0 / 10 + y / 1e5 };
      pts.push(p);
      box[0] = Math.min(box[0], p.lng); box[1] = Math.min(box[1], p.lat); box[2] = Math.max(box[2], p.lng); box[3] = Math.max(box[3], p.lat);
    }
    return { limit: Number(limit), sure: sure === '1', road: names[name] || '', pts, box };
  });
}

/** 가족이 고친 값 중 이 길에 맞는 가장 새것. 이름 있는 길은 3km, 이름 없는 길은 300m 안에서만 같은 길로 본다 */
export function fixFor(fixes, road, at) {
  let best = null;
  for (const f of fixes) if (f.road === road && (!best || f.at > best.at) && distanceM(f, at) < (road ? 3000 : 300)) best = f;
  return best?.limit ? best : null; // limit 이 null 이면 '원래대로'
}

/**
 * 그 자리·그 방향의 도로. 못 찾으면 null.
 * @returns {{ road: string, limit: number, sure: boolean, fixed: boolean }} 고가 아래처럼 여러 길이 겹치면 헛빨강이 없도록 높은 쪽
 */
export function limitAt(links, { lat, lng, heading }, fixes = []) {
  if (!Number.isFinite(heading)) return null;
  const kx = 111195 * Math.cos((lat * Math.PI) / 180);
  const ky = 111195;
  const [px, py] = [NEAR / kx, NEAR / ky];
  const found = [];
  for (const { limit, sure, road, pts, box } of links) {
    if (lng < box[0] - px || lng > box[2] + px || lat < box[1] - py || lat > box[3] + py) continue;
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = [(pts[i - 1].lng - lng) * kx, (pts[i - 1].lat - lat) * ky];
      const [dx, dy] = [(pts[i].lng - pts[i - 1].lng) * kx, (pts[i].lat - pts[i - 1].lat) * ky];
      const len = dx * dx + dy * dy;
      if (!len) continue;
      const k = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
      const d = Math.hypot(ax + dx * k, ay + dy * k);
      if (d > NEAR || d >= best) continue;
      const turn = Math.abs(((Math.atan2(dx, dy) * 180) / Math.PI - heading + 540) % 360 - 180);
      if (turn <= TURN) best = d;
    }
    if (best <= NEAR) found.push({ limit, sure, road, d: best });
  }
  if (!found.length) return null;
  found.sort((a, b) => a.d - b.d);
  const [near] = found;
  const fix = fixFor(fixes, near.road, { lat, lng });
  if (fix) return { road: near.road, limit: fix.limit, sure: true, fixed: true };
  const close = found.filter((f) => f.d <= near.d + 10);
  const top = close.reduce((a, b) => (b.limit > a.limit || (b.limit === a.limit && b.sure) ? b : a));
  return { road: near.road, limit: top.limit, sure: top.sure && close.every((f) => f.limit), fixed: false };
}

/** 보호구역 자리들. 한 줄 = '값,종류,경도,위도,반경,도로 이름' */
export const readZones = (text, x0, y0) => text.split('\n').filter(Boolean).map((line) => {
  const [limit, kind, x, y, r, ...name] = line.split(',');
  return { limit: Number(limit), kind, lng: x0 / 10 + x / 1e5, lat: y0 / 10 + y / 1e5, r: Number(r), road: name.join(',') };
});
/** 지금 지나는 보호구역. 구역의 끝은 자료에 없어서 '속도를 넘었다'고 하지 않고 표지판만 보인다 */
export function zoneAt(zones, loc, road) {
  const hit = zones.filter((z) => (!z.road || z.road === road) && distanceM(z, loc) <= z.r);
  return hit.find((z) => z.kind === 'c' && z.limit) || hit.find((z) => z.limit) || hit[0] || null; // 숫자를 아는 쪽을 먼저
}

/** 0.1도 칸 파일. 받는 중이거나 없는 칸은 빈 목록 */
export function tileCache(dir, read, onLoad) {
  const tiles = new Map();
  return (lat, lng) => {
    const [x, y] = [Math.floor(lng * 10), Math.floor(lat * 10)];
    const key = `${x}_${y}`;
    if (!tiles.has(key)) {
      tiles.set(key, []);
      if (lat > 33 && lat < 39 && lng > 124 && lng < 132) {
        fetch(`${BASE}${dir}${key}.txt`).then((r) => (r.ok ? r.text() : r.status === 404 ? '' : Promise.reject(new Error(r.status))))
          .then((t) => { tiles.set(key, read(t, x, y)); onLoad?.(); }).catch(() => setTimeout(() => tiles.delete(key), 30_000));
      }
      if (tiles.size > 30) tiles.delete(tiles.keys().next().value);
    }
    return tiles.get(key);
  };
}
const tile = tileCache('', readTile);
const zoneTile = tileCache('zone/', readZones);
export function zoneNow(loc, road = roadLimit(loc)) {
  const z = loc.status === 'vehicle' && road ? zoneAt(zoneTile(loc.lat, loc.lng), loc, road.road) : null;
  return z && schoolZone(z, road);
}
/**
 * 숫자를 모르는 학교·유치원·어린이집 앞은 30 으로 본다. 경찰 자료의 어린이보호구역 속도 카메라 91%가 30 이다 (2026-12-30 에 셈).
 * 나머지 9%(40·50)는 큰길이라, 60 이상으로 확인된 길은 숫자 없이 알리고 70 이상 큰길은 알리지 않는다. 가족이 고친 길은 그 숫자가 먼저다
 */
export function schoolZone(z, road) {
  if (z.limit) return z;
  if (road.limit >= 70) return null;
  if (road.sure && road.limit >= 60) return z;
  return { ...z, limit: road.fixed ? road.limit : 30 };
}
export const zoneText = (z) => (!z.limit ? '학교 앞' : z.kind === 'c' ? '어린이' : '노인');

/** 단속 카메라 자리. 한 줄 = '값(신호만 보면 0),경도,위도,도로 이름' */
export const readCameras = (text, x0, y0) => text.split('\n').filter(Boolean).map((line) => {
  const [a, b, c, ...name] = line.split(',');
  const [limit, x, y] = [a, b, c].map(Number);
  return { id: `${x0}_${y0}_${x}_${y}_${limit}`, limit, road: name.join(','), lng: x0 / 10 + x / 1e5, lat: y0 / 10 + y / 1e5 };
});
let camerasReady = null;
export const onCameras = (fn) => { camerasReady = fn; return () => { if (camerasReady === fn) camerasReady = null; }; };
const cameraTile = tileCache('cam/', readCameras, () => camerasReady?.());
const AHEAD = 500;
/** 가는 길 앞쪽의 가장 가까운 카메라 (순수 함수). 같은 이름의 길에 있는 것만 본다. 이름을 모르면 거의 정면일 때만 */
export function aheadOf(cameras, { lat, lng, heading }, road) {
  let best = null;
  for (const c of cameras) {
    const m = distanceM(c, { lat, lng });
    if (m > AHEAD || (best && m >= best.m)) continue;
    const known = road && c.road;
    if (known && c.road !== road) continue;
    const to = (Math.atan2((c.lng - lng) * Math.cos((lat * Math.PI) / 180), c.lat - lat) * 180) / Math.PI;
    const turn = Math.abs(((to - heading + 540) % 360) - 180);
    if (turn > (known ? (m < 80 ? 60 : 40) : 12) || (!known && m > 300)) continue;
    best = { ...c, m };
  }
  return best;
}
/** 손으로 찍은 자리가 놓인 길 이름들 (순수 함수). 갓길·건너편에 찍기도 하므로 넓게 보고, 비슷하게 가까운 길은 모두 친다 */
export function roadsNear(links, { lat, lng }) {
  const [kx, ky] = [111195 * Math.cos((lat * Math.PI) / 180), 111195];
  const found = [];
  for (const { road, pts, box } of links) {
    if (lng < box[0] - 45 / kx || lng > box[2] + 45 / kx || lat < box[1] - 45 / ky || lat > box[3] + 45 / ky) continue;
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = [(pts[i - 1].lng - lng) * kx, (pts[i - 1].lat - lat) * ky];
      const [dx, dy] = [(pts[i].lng - pts[i - 1].lng) * kx, (pts[i].lat - pts[i - 1].lat) * ky];
      const len = dx * dx + dy * dy;
      const k = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      best = Math.min(best, Math.hypot(ax + dx * k, ay + dy * k));
    }
    if (best <= 45) found.push({ road, d: best });
  }
  const near = Math.min(...found.map((f) => f.d));
  return [...new Set(found.filter((f) => f.d <= near + 12).map((f) => f.road))];
}
/** 고정식과 가족이 표시한 이동식 자리(traps) 중 앞쪽의 가장 가까운 것. 이동식은 이 길의 제한 속도를 함께 준다 */
export function cameraAhead(loc, now, traps = []) {
  if (!loc || loc.status !== 'vehicle' || !Number.isFinite(loc.heading) || now - loc.updatedAt > 20_000) return null;
  const road = roadLimit(loc);
  if (!road) return null;
  const d = AHEAD / 88_000;
  const moving = traps.filter((t) => distanceM(t, loc) <= AHEAD).map((t) => {
    const roads = roadsNear(tile(t.lat, t.lng), t);
    return { ...t, trap: t.kind !== 'camfix', family: true, limit: t.limit || (road.sure ? road.limit : 0), road: roads.includes(road.road) ? road.road : roads[0] || '' };
  });
  return aheadOf([...camerasIn({ south: loc.lat - d, north: loc.lat + d, west: loc.lng - d, east: loc.lng + d }), ...moving], loc, road.road);
}
/** 화면 안의 카메라. 좁은 화면만 묻는다(칸 넷 안팎) */
export function camerasIn({ south, west, north, east }) {
  const found = [];
  for (let x = Math.floor(west * 10); x <= Math.floor(east * 10); x++) {
    for (let y = Math.floor(south * 10); y <= Math.floor(north * 10); y++) found.push(...cameraTile((y + 0.5) / 10, (x + 0.5) / 10));
  }
  return found.filter((c) => c.lat > south && c.lat < north && c.lng > west && c.lng < east);
}

let family = []; // 가족이 고친 값들
const LIMITS = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
export const SIGNS = LIMITS.slice(1, 10);
export function setFamilyLimits(members) {
  family = members.flatMap((m) => (Array.isArray(m.limits) ? m.limits : [])).filter((f) => f && typeof f.road === 'string' && (f.limit === null || LIMITS.includes(f.limit)) && [f.lat, f.lng, f.at].every(Number.isFinite));
}
/** 내가 고친 목록에 하나를 더한다. 같은 길의 옛것은 버리고 새것부터 80개까지만 둔다 */
export const addFix = (mine, fix) => [fix, ...(mine || []).filter((f) => f.road !== fix.road || distanceM(f, fix) > (fix.road ? 1500 : 150))].slice(0, 80);

export const roadLimit = (loc) => (loc.status === 'vehicle' ? limitAt(tile(loc.lat, loc.lng), loc, family) : null);

/** 마지막으로 빨개졌던 길. 운전 중에는 만지지 않고 차를 세운 뒤에 고칠 수 있게 30분 동안 기억한다 */
const reds = new Map();
export const noteRed = (id, loc) => { const r = roadLimit(loc); if (r) reds.set(id, { ...r, lat: loc.lat, lng: loc.lng, at: loc.updatedAt }); };
export function roadToFix(id, loc, now) {
  const r = loc && roadLimit(loc);
  if (r) return { ...r, lat: loc.lat, lng: loc.lng, now: true };
  const red = reds.get(id);
  return red && loc?.status !== 'vehicle' && now - red.at < 30 * 60_000 ? red : null;
}

const HOLD_MS = 3000; // 잠깐 튄 속도로 빨개지지 않게 이만큼 이어질 때만
/**
 * 제한 속도를 넘었는지 (순수 함수). 넘는 상태가 3초 이어지면 켜지고, 제한 속도 밑으로 내려오면 바로 꺼진다.
 * limit: 숫자 = 확실한 제한 속도, 0 = 길은 알지만 확실하지 않음(바로 끈다), null = 길을 못 찾음
 * 가족 위치는 10초 넘게 걸려 오기도 한다. 5 넘게 초과했고 바로 앞 속도와도 이어지면 기다리지 않고 켠다.
 * @returns { limit, since, over, kmh }
 */
export function overLimit(prev, limit, kmh, now) {
  if (limit === 0) return null;
  // 교차로처럼 잠깐 도로를 못 찾는 틈에는 조금 전 값을 이어 쓴다
  const seen = limit ? { limit, at: now } : prev && now - prev.at < 6000 ? { limit: prev.limit, at: prev.at } : null;
  if (!seen) return null;
  if (kmh <= seen.limit + (prev && prev.over ? 0 : 2)) return { ...seen, since: 0, over: false, kmh };
  const since = (prev && prev.since) || now;
  const clear = kmh >= seen.limit + 5 && prev && prev.limit === seen.limit && Math.abs(kmh - prev.kmh) <= 15 && now - prev.at >= HOLD_MS;
  return { ...seen, since, over: Boolean(prev && prev.over && prev.limit === seen.limit) || Boolean(clear) || now - since >= HOLD_MS, kmh };
}
