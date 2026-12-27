import { expect, test } from 'vitest';
import { distanceM } from '../../src/services/geo.js';
import { gatherNear } from '../../src/services/insights.js';
import { rideGroups } from '../../src/services/rides.js';
import { steady } from '../../src/services/steady.js';

const M = 1 / 111195;
const T = { lat: 33.25, lng: 126.42 };
const at = (n, e, accuracy) => ({ lat: T.lat + n * M, lng: T.lng + (e * M) / Math.cos((T.lat * Math.PI) / 180), accuracy });

test('가만히 있으면 흔들리는 값보다 진짜 자리에 가깝고, 덜 움직인다', () => {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  let st = null; let raw = 0; let calm = 0; let walkRaw = 0; let walkCalm = 0; let p0; let q0;
  for (let i = 0; i < 60; i++) {
    const f = at(rnd() * 40, rnd() * 40, 18);
    const s = steady(st, f, 0.5);
    st = s.state;
    if (i > 10) { raw += distanceM(T, f); calm += distanceM(T, s); walkRaw += distanceM(p0, f); walkCalm += distanceM(q0, s); }
    p0 = f; q0 = s;
  }
  expect(calm).toBeLessThan(raw / 3);
  expect(walkCalm).toBeLessThan(walkRaw / 8);
});
test('혼자 튄 값은 버리고, 계속되면 따라간다. 멀리 가면 바로 따라간다', () => {
  let s = steady(null, at(0, 0, 8), 0);
  s = steady(s.state, at(70, 0, 10), 0);
  expect(distanceM(T, s)).toBeLessThan(1);
  s = steady(s.state, at(70, 0, 10), 0);
  s = steady(s.state, at(70, 0, 10), 0);
  expect(distanceM(T, s)).toBeGreaterThan(65);
  s = steady(steady(null, at(0, 0, 8), 0).state, at(300, 0, 10), 0);
  expect(distanceM(T, s)).toBeGreaterThan(290);
});
test('움직이면 실제 값 그대로', () => {
  const s = steady(steady(null, at(0, 0, 8), 0).state, at(6, 0, 8), 4);
  expect(s).toMatchObject({ held: false, lat: at(6, 0, 8).lat });
});

const now = 1_800_000_000_000;
const sit = (n, e, accuracy, over = {}) => ({ ...at(n, e, accuracy), status: 'still', speedKmh: 0, updatedAt: now, ...over });
test('식당에 같이 있으면 정확한 폰 쪽으로 모인다', () => {
  const l = gatherNear({ a: sit(0, 0, 5), b: sit(0, 35, 30), c: sit(400, 0, 5) }, now);
  expect([l.a.lat, l.a.lng]).toEqual([l.b.lat, l.b.lng]);
  expect(distanceM(l.a, T)).toBeLessThan(3);
  expect(distanceM(l.c, T)).toBeGreaterThan(390);
});
test('정확한 폰끼리 50m 떨어졌거나, 지나가는 차, SOS 는 모으지 않는다', () => {
  const src = { a: sit(0, 0, 5), b: sit(0, 50, 5), c: sit(3, 0, 5, { status: 'vehicle', speedKmh: 30 }), d: sit(2, 0, 5) };
  expect(gatherNear(src, now, ['d'])).toEqual(src);
});
test('막 출발한 차: 한 폰이 느린 값을 올려 둔 상태여도 하나로', () => {
  const car = (m, over) => ({ ...at(m, 0, 5), status: 'vehicle', speedKmh: 44, heading: 0, updatedAt: now, ...over });
  expect(rideGroups({ a: car(0), b: car(-110, { status: 'walk', speedKmh: 5, heading: 5, updatedAt: now - 8000 }) }, now)).toEqual([['a', 'b']]);
  expect(rideGroups({ a: car(0), b: car(-110, { status: 'still', speedKmh: 0, heading: null }) }, now)).toEqual([]);
});

/** 실내에서 천천히 떠다니는 신호: 1초마다, 걷는 속도로 잘못 잡힌다 */
function wander(path, sec, sd = 8, acc = 12) {
  let seed = 12345; let x = 0; let y = 0;
  const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
  const a = Math.exp(-1 / 40); let st = null; let last = null;
  const out = { road: 0, held: 0, far: 0, lag: 0 };
  for (let t = 0; t < sec; t++) {
    x = a * x + Math.sqrt(1 - a * a) * sd * g(); y = a * y + Math.sqrt(1 - a * a) * sd * g();
    const [n, v] = path(t);
    const s = steady(st, { ...at(n + y, x, acc * (0.7 + 0.6 * r())), time: now + t * 1000 }, v * 3.6 + Math.abs(g()) * 2);
    if (last) out.road += distanceM(last, s);
    last = s; st = s.state; out.held += s.held ? 1 : 0;
    out.far = Math.max(out.far, distanceM(at(n, 0), s));
  }
  return out;
}
test('실내에 30분 앉아 있으면 걷는 속도로 잡혀도 자리를 지킨다', () => {
  const r = wander(() => [0, 0], 1800);
  expect(r.held).toBeGreaterThan(1650);
  expect(r.road).toBeLessThan(400);
});
test('앉아 있다가 걷거나 차로 떠나면 곧 따라간다', () => {
  expect(wander((t) => (t < 300 ? [0, 0] : [(t - 300) * 1.2, 1.2]), 600, 4, 8).far).toBeLessThan(35);
  expect(wander((t) => (t < 120 ? [0, 0] : [(t - 120) * 12, 12]), 240, 4, 6).far).toBeLessThan(35);
});
