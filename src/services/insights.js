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
    out.push({ ids: g.map((m) => m.id), lat: at.reduce((n, p) => n + p.lat, 0) / g.length, lng: at.reduce((n, p) => n + p.lng, 0) / g.length, placeId: at.find((p) => p.place)?.place.id || null });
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
