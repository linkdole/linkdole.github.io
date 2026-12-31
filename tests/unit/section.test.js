import { expect, test } from 'vitest';
import { addPin, pinsFrom, splitTraps } from '../../src/services/pins.js';
import { decode, encode, makeSection, onSection, readSections, sectionStep, sectionView } from '../../src/services/sectionMath.js';
import { routeSection } from '../../src/services/sectionRoute.js';

const M = 111_195;
const [LAT, LNG] = [36, 127];
const kx = M * Math.cos((LAT * Math.PI) / 180);
const at = (e, n) => ({ lat: LAT + n / M, lng: LNG + e / kx });
// 북쪽으로 6km 곧은 길. 제한 100
const sec = makeSection({ id: 'a', limit: 100, len: 6000, name: '길', roads: ['길'], pts: [at(0, 0), at(0, 3000), at(0, 6000)] });
/** 시작 300m 앞에서부터 1초마다. speed(초) = km/h, jitter = GPS 흔들림 */
function drive(speed, { from = -300, secs = 400, jitter = 0, skip = () => false, road = '길', side = 4, list = [sec], state = null } = {}) {
  let [n, st, seed] = [from, state, 1];
  const views = [];
  const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * jitter; };
  for (let i = 0; i < secs; i++) {
    const v = speed(i, n);
    n += v / 3.6;
    if (skip(i, n)) continue;
    const t = 1e6 + i * 1000;
    st = sectionStep(st, list, { ...at(side + noise(), n + noise()), heading: v >= 10 ? 0 : undefined, t, kmh: v, driving: v > 20, accuracy: 6, road });
    views.push({ n, v: sectionView(st, list, t) });
  }
  return views;
}
const endOf = (views) => views.find((x) => x.v?.ended)?.v;

test('고르게 달리면 평균이 그 속도다. GPS가 흔들려도 0.5 안', () => {
  expect(endOf(drive(() => 97)).avg).toBeCloseTo(97, 1);
  expect(Math.abs(endOf(drive(() => 97, { jitter: 8 })).avg - 97)).toBeLessThan(0.5);
});
test('앞은 120, 뒤는 80이면 거리와 시간으로 잰 평균이고, 넘었을 때 맞출 속도가 맞다', () => {
  const views = drive((i, n) => (n < 3000 ? 120 : 80));
  expect(endOf(views).avg).toBeCloseTo(96, 0);
  const half = views.find((x) => x.n > 2950).v;
  expect(half.over).toBe(true);
  // 그 속도로 남은 길을 가면 끝에서 딱 제한 속도
  const total = drive((i, n) => (n < 2950 ? 120 : half.aim));
  expect(endOf(total).avg).toBeLessThanOrEqual(100.2);
  expect(endOf(total).avg).toBeGreaterThan(98);
});
test('굴 안에서 신호가 끊겨도 나오면 이어서 맞게 잰다', () => {
  expect(endOf(drive(() => 90, { skip: (i, n) => n > 1000 && n < 4500 })).avg).toBeCloseTo(90, 1);
});
test('시작을 못 보았으면 평균을 지어내지 않는다', () => {
  const views = drive(() => 90, { from: 1500 });
  const v = views.find((x) => x.v).v;
  expect(v.avg).toBe(null);
  expect(v.left).toBeGreaterThan(0);
  expect(endOf(views).avg).toBe(null);
  expect(endOf(drive(() => 90, { skip: (i, n) => n > -200 && n < 700 })).avg).toBe(null); // 시작점 앞뒤로 끊김
});
test('반대 방향과 옆길에서는 켜지지 않는다', () => {
  expect(drive(() => 90, { road: '옆길' }).some((x) => x.v)).toBe(false);
  expect(drive(() => 90, { side: 70 }).some((x) => x.v)).toBe(false);
  const back = makeSection({ ...sec, id: 'b', pts: [...sec.pts].reverse() });
  expect(drive(() => 90, { list: [back] }).some((x) => x.v)).toBe(false);
});
test('막혀서 서도 시간은 간다', () => {
  const v = endOf(drive((i, n) => (n > 2000 && i < 160 ? 0 : 90), { secs: 500 }));
  expect(v.avg).toBeGreaterThan(50); expect(v.avg).toBeLessThan(80);
});
test('이어 붙은 구간은 끝나자마자 다음 것을 잰다', () => {
  const next = makeSection({ ...sec, id: 'n', len: 3000, pts: [at(0, 6000), at(0, 9000)] });
  const views = drive(() => 90, { list: [sec, next], secs: 420 });
  expect(views.find((x) => x.n > 7000).v.left).toBeLessThan(2100);
  expect(endOf(views).avg).toBeCloseTo(90, 1);
});
test('글로 적고 읽기', () => {
  const pts = [{ lng: 126.12345, lat: 33.5 }, { lng: 126.2, lat: 33.49999 }];
  expect(decode(encode(pts)).map((p) => [p.lng, p.lat])).toEqual(pts.map((p) => [p.lng, p.lat]));
  const r = readSections(`80,7000,일주로,일주로|서로,${encode(pts)}\n-2,80,12612345,3350000`);
  expect(r.list[0]).toMatchObject({ limit: 80, len: 7000, roads: ['일주로', '서로'] });
  expect(r.loose[0]).toMatchObject({ end: true, limit: 80 });
  expect(onSection(sec, at(3, 1500)).s).toBeCloseTo(1500, 0);
});
test('찍은 두 점을 가는 방향 길로 잇는다. 거꾸로는 안 이어진다', () => {
  const link = (a, b, road = '길') => { const pts = [a, b].map((p) => ({ lng: Math.round(p.lng * 1e5) / 1e5, lat: Math.round(p.lat * 1e5) / 1e5 })); return { limit: 80, sure: true, road, pts, box: [Math.min(pts[0].lng, pts[1].lng), Math.min(pts[0].lat, pts[1].lat), Math.max(pts[0].lng, pts[1].lng), Math.max(pts[0].lat, pts[1].lat)] }; };
  const links = [link(at(0, 0), at(0, 1000)), link(at(0, 1000), at(0, 2000)), link(at(0, 1000), at(900, 1100), '샛길')];
  const r = routeSection(links, at(10, 200), at(-8, 1700));
  expect(Math.abs(r.len - 1500)).toBeLessThan(3);
  expect(r.limit).toBe(80);
  expect(routeSection(links, at(0, 1700), at(0, 200))).toBe(null);
  const pin = { id: 'z', name: '구간단속', kind: 'camsec', lat: LAT, lng: LNG, at: 1, limit: 80, sec: { len: r.len, name: r.name, roads: r.roads, code: encode(r.pts) } };
  const { secs, shops } = splitTraps(pinsFrom([{ pins: addPin([], pin) }, { pins: [{ ...pin, id: 'y', sec: { ...pin.sec, code: '<x>' } }] }]));
  expect(secs.map((s) => s.id)).toEqual(['z']); expect(shops).toEqual([]);
});
