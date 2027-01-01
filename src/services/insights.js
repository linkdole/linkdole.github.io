/** 저장된 경로와 위치에서 뽑아내는 것들: 머문 곳, 이동, 운전 요약, 도착 예정, 같이 있음, 동네 탐험률 (모두 순수 함수) */
import { EXPLORE_KM, TOGETHER_M, TRIP_MAX_MS, isStale } from '../config.js';
import { distanceM, pathLengthM } from './geo.js';
import { cellOf, cellRing } from './hexGrid.js';

const STAY_MS = 10 * 60_000;
const STAY_M = 120;

export const placeNear = (places, p) => places
  .map((x) => ({ x, d: distanceM(x, p) }))
  .filter(({ x, d }) => d <= x.radius + 30)
  .sort((a, b) => a.x.radius - b.x.radius)[0]?.x || null;

/**
 * 하루 경로를 '머묾'과 '이동'으로 나눈다.
 * 멈춰 있는 동안에는 점이 안 쌓이므로, 다음 점이 생길 때까지 그 자리에 있던 것으로 본다. (멀리서 다시 나타나면 끊긴 것)
 * @param until 마지막 자리에 언제까지 있었는지 (오늘이면 지금, 지난 날이면 null)
 */
export function timeline(points, places, until = null) {
  const out = [];
  let road = [];
  const flush = () => {
    const km = pathLengthM(road) / 1000;
    if (road.length > 1 && km >= 0.15) {
      const top = Math.max(...road.map((p) => p.v || 0));
      let car = 0;
      for (let i = 1; i < road.length; i++) if ((road[i].v || 0) >= 15) car += distanceM(road[i - 1], road[i]);
      out.push({ type: 'move', from: road[0].t, to: road.at(-1).t, km, top: Math.round(top), car: car / 1000 > km / 2, points: road });
    }
    road = [];
  };
  let i = 0;
  while (i < points.length) {
    let j = i + 1;
    while (j < points.length && distanceM(points[i], points[j]) <= STAY_M) j++;
    const last = points[j - 1];
    const next = points[j];
    const to = !next ? Math.max(last.t, until || 0) : distanceM(last, next) < 3000 ? next.t : last.t;
    if (to - points[i].t >= STAY_MS) {
      road.push(points[i]);
      flush();
      const place = placeNear(places, points[i]);
      out.push({ type: 'stay', from: points[i].t, to, lat: points[i].lat, lng: points[i].lng, place, now: !next && Boolean(until) });
      road = [{ ...last, t: to }];
      i = j;
    } else {
      // 오래 끊겼다가 멀리서 나타났으면 이어 붙이지 않는다
      if (road.length && points[i].t - road.at(-1).t > 20 * 60_000) flush();
      road.push(points[i]);
      i++;
    }
  }
  flush();
  return out;
}

/** 여러 날의 이동을 모은 운전 요약 */
export function driveSummary(items) {
  const cars = items.filter((x) => x.type === 'move' && x.car);
  return { count: cars.length, km: cars.reduce((n, x) => n + x.km, 0), top: Math.max(0, ...cars.map((x) => x.top)) };
}

export const fastColor = (kmh) => (kmh >= 100 ? '#C0392B' : kmh >= 60 ? '#F0954B' : null);
/** 빨리 달린 구간만: [{ color, line }] */
export function fastParts(points) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const color = points[i].t - points[i - 1].t < 5 * 60_000 ? fastColor(points[i].v || 0) : null;
    if (!color) continue;
    const prev = out.at(-1);
    if (prev && prev.end === i - 1 && prev.color === color) { prev.line.push(points[i]); prev.end = i; } else out.push({ color, line: [points[i - 1], points[i]], end: i });
  }
  return out;
}

/**
 * '가는 중' 진행 상황. 길찾기 서버에 위치를 보내지 않고 직선거리와 지금 속도로 어림한다.
 * @returns null(끝났거나 볼 수 없음) 또는 { km, min(모르면 null), ratio }
 */
export function tripProgress(trip, loc, now, target = null) {
  if (!trip || !loc || now - trip.at > TRIP_MAX_MS) return null;
  const goal = target || trip;
  const d = distanceM(loc, goal);
  if (d <= (trip.radius || 80)) return null;
  const road = d * 1.3;
  const kmh = isStale(loc, now) || loc.status === 'still' ? 0 : loc.status === 'walk' ? Math.max(3.5, loc.speedKmh) : Math.min(70, Math.max(22, loc.speedKmh * 0.8));
  return { km: road / 1000, min: kmh ? Math.max(1, Math.round((road / 1000 / kmh) * 60)) : null, ratio: Math.min(1, Math.max(0, 1 - d / Math.max(trip.startM || d, d))) };
}

/**
 * 실내에서는 위성 신호가 막혀 같은 집에 있어도 폰마다 수십 m 씩 어긋나고, 가만히 있어도 1~3km/h 로 잡힌다.
 * 등록한 장소 안에 머무는 사람은 그 장소 자리에 모아 보여 준다. 걸어 나가거나 차를 타면 바로 실제 자리로 돌아간다.
 * @param skip 방금까지 차를 탄 사람. 집 앞에 잠깐 섰을 뿐인데 차에서 집으로 튕겨 갔다가 돌아오지 않게
 */
export function gatherAtPlaces(locations, places, skip = []) {
  const out = {};
  for (const [id, loc] of Object.entries(locations)) {
    const home = loc?.place && !skip.includes(id) && loc.status !== 'vehicle' && (loc.speedKmh || 0) < 4 && places.find((p) => p.id === loc.place.id);
    out[id] = home ? { ...loc, lat: home.lat, lng: home.lng, accuracy: Math.min(loc.accuracy || 0, 30), speedKmh: 0, status: 'still', heading: null, settled: true } : loc;
  }
  return out;
}

/**
 * 등록하지 않은 곳(식당, 카페)에 같이 앉아 있을 때도 폰마다 어긋나 길 건너에 있는 것처럼 보인다.
 * 오차 안에서 붙어 있는 사람끼리, 오차가 작은 폰을 더 믿어 한자리에 모은다.
 * @param skip 실제 자리를 그대로 보여야 하는 사람(SOS)
 */
export function gatherNear(locations, now, skip = []) {
  const left = Object.keys(locations).filter((id) => {
    const l = locations[id];
    return l && !l.settled && !skip.includes(id) && l.status !== 'vehicle' && (l.speedKmh || 0) < 3 && !isStale(l, now);
  });
  const out = { ...locations };
  while (left.length) {
    const g = [left.shift()];
    const near = (a, b) => distanceM(locations[a], locations[b]) <= Math.min(60, Math.max(25, (locations[a].accuracy || 0) + (locations[b].accuracy || 0)));
    // 줄줄이 이어 붙지 않게 모두와 가까운 사람만 넣는다
    for (let i = 0; i < left.length; i++) if (g.every((x) => near(x, left[i]))) g.push(left.splice(i--, 1)[0]);
    if (g.length < 2) continue;
    const w = g.map((id) => 1 / Math.max(5, locations[id].accuracy || 50) ** 2);
    const sum = w.reduce((a, b) => a + b, 0);
    const mid = (k) => g.reduce((n, id, i) => n + locations[id][k] * w[i], 0) / sum;
    const at = { lat: mid('lat'), lng: mid('lng') };
    for (const id of g) out[id] = { ...locations[id], ...at };
  }
  return out;
}

/** 지금 같이 있는 사람들: [{ ids, lat, lng, placeId }] */
export function together(members, locations, now) {
  const left = members.filter((m) => m.sharing && locations[m.id] && !isStale(locations[m.id], now) && (locations[m.id].accuracy || 0) <= 80);
  const out = [];
  while (left.length) {
    const g = [left.shift()];
    for (let i = 0; i < left.length; i++) {
      if (g.some((m) => distanceM(locations[m.id], locations[left[i].id]) <= TOGETHER_M)) { g.push(left.splice(i, 1)[0]); i = -1; }
    }
    if (g.length < 2) continue;
    const at = g.map((m) => locations[m.id]);
    out.push({ ids: g.map((m) => m.id), lat: at.reduce((n, p) => n + p.lat, 0) / g.length, lng: at.reduce((n, p) => n + p.lng, 0) / g.length, placeId: at.find((p) => p.place)?.place.id || null, settled: at.every((p) => p.settled) });
  }
  return out;
}

/** 집 둘레 3km 안의 모든 칸 */
export function cellsAround(home, km = EXPLORE_KM) {
  const [q0, r0] = cellOf(home).split(',').map(Number);
  const n = Math.ceil((km * 1000) / 190) + 1;
  const out = new Set();
  for (let q = -n; q <= n; q++) {
    for (let r = -n; r <= n; r++) {
      const key = `${q0 + q},${r0 + r}`;
      const ring = cellRing(key);
      const mid = { lat: (ring[0][0] + ring[3][0]) / 2, lng: (ring[0][1] + ring[3][1]) / 2 };
      if (distanceM(home, mid) <= km * 1000) out.add(key);
    }
  }
  return out;
}
export function exploredPercent(cells, around) {
  let n = 0;
  for (const c of new Set(cells)) if (around.has(c)) n++;
  return around.size ? (n / around.size) * 100 : 0;
}

/** 비행기로 건너뛴 구간: 점이 끊겼다가 아주 멀리서, 차로는 낼 수 없는 빠르기로 다시 나타난 것 */
export function flights(points) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const km = distanceM(a, b) / 1000;
    const hours = (b.t - a.t) / 3600_000;
    if (km >= 80 && hours > 0.25 && km / hours >= 130) out.push({ type: 'flight', from: a.t, to: b.t, km, points: [a, b] });
  }
  return out;
}

/**
 * 하루를 몇 초짜리 재생으로 줄인다. 머문 시간은 짧게, 움직인 시간은 거리에 맞춰 길게.
 * @param items timeline() + flights() 를 시간순으로 합친 것
 * @returns { length(초), frames: [{ u, t, lat, lng, v, item }] }
 */
export function replayFrames(items) {
  const frames = [];
  let u = 0;
  for (const item of items) {
    if (item.type === 'stay') {
      frames.push({ u, t: item.from, lat: item.lat, lng: item.lng, v: 0, item }, { u: u + 1.1, t: item.to, lat: item.lat, lng: item.lng, v: 0, item });
      u += 1.1;
      continue;
    }
    const secs = item.type === 'flight' ? 2.5 : Math.min(9, 2 + item.km * 0.45);
    const span = Math.max(1, item.to - item.from);
    for (const p of item.points) frames.push({ u: u + ((p.t - item.from) / span) * secs, t: p.t, lat: p.lat, lng: p.lng, v: p.v || 0, item });
    u += secs;
  }
  return { length: u, frames };
}
export function frameAt({ frames, length }, u) {
  if (!frames.length) return null;
  const x = Math.min(length, Math.max(0, u));
  let i = 1;
  while (i < frames.length - 1 && frames[i].u < x) i++;
  const [a, b] = [frames[i - 1], frames[i] || frames[i - 1]];
  const k = b.u > a.u ? Math.min(1, Math.max(0, (x - a.u) / (b.u - a.u))) : 1;
  const mix = (n) => a[n] + (b[n] - a[n]) * k;
  return { t: mix('t'), lat: mix('lat'), lng: mix('lng'), v: Math.round(b.v), item: k < 1 ? a.item === b.item ? a.item : b.item : b.item };
}

/**
 * 두 사람이 같이 있었던 시간(분). 5분마다 두 사람의 자리를 견준다.
 * 멈춰 있으면 점이 안 쌓이므로 다음 점까지 그 자리에 있던 것으로 보되, 멀리서 다시 나타났거나 14시간이 넘으면 모르는 것으로 친다.
 */
export function togetherMinutes(a, b, until, onStep) {
  if (!a.length || !b.length) return 0;
  const STEP = 5 * 60_000;
  const walker = (points) => {
    let i = 0;
    return (t) => {
      while (i < points.length - 1 && points[i + 1].t <= t) i++;
      const p = points[i];
      const next = points[i + 1];
      if (t < p.t || t - p.t > 14 * 3600_000) return null;
      return next && t - p.t > STEP && distanceM(p, next) > 3000 ? null : p;
    };
  };
  const [atA, atB] = [walker(a), walker(b)];
  let n = 0;
  for (let t = Math.max(a[0].t, b[0].t); t <= until; t += STEP) {
    const [p, q] = [atA(t), atB(t)];
    if (p && q && distanceM(p, q) <= STAY_M) { n += 5; onStep?.(p); }
  }
  return n;
}

/** 함께 있던 등록 장소 이름. 오래 있던 순서, 10분 넘은 곳만 */
export function togetherSpots(a, b, places, until) {
  const sum = {};
  togetherMinutes(a, b, until, (p) => { const x = placeNear(places, p); if (x) sum[x.name] = (sum[x.name] || 0) + 5; });
  return Object.entries(sum).filter(([, m]) => m >= 10).sort((x, y) => y[1] - x[1]).map(([name]) => name);
}

/** 직선거리로 어림한 이동 시간(분). 길찾기 서버에 위치를 보내지 않는다 */
export function travelMinutes(meters) {
  const km = (meters * 1.3) / 1000;
  const at = (kmh) => Math.max(1, Math.round((km / kmh) * 60));
  return { walk: at(4.5), bike: at(14), car: at(km < 5 ? 22 : km < 20 ? 35 : 55) };
}
