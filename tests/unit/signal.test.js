import { expect, test } from 'vitest';
import { inCar, trackCars } from '../../src/services/cars.js';
import { distanceM } from '../../src/services/geo.js';
import { gatherAtPlaces } from '../../src/services/insights.js';
import { steady } from '../../src/services/steady.js';

const M = 1 / 111195;
const t0 = 1_800_000_000_000;
const home = { id: 'h', lat: 33.26, lng: 126.4, radius: 100 };

test.each([[6, 9, 5], [28, 17, 6]])('신호에 40초 섰다가 출발하면 바로 따라온다 (오차 %dm)', (accuracy, far, sec) => {
  let st = null; let m = 0; let worst = 0; let jump = 0; let prev = null; let firstReal = null;
  for (let t = 0; t < 90; t++) {
    const v = t < 30 ? 40 : t < 70 ? 0 : Math.min(40, (t - 70) * 6);   // 달리다 30초에 서고 70초에 출발
    m += v / 3.6;
    const noise = Math.sin(t * 1.7) * 1.5;
    const s = steady(st, { lat: 33.25 + (m + noise) * M, lng: 126.42, accuracy, time: t0 + t * 1000 }, v);
    st = s.state;
    if (t >= 70) {
      worst = Math.max(worst, distanceM(s, { lat: 33.25 + m * M, lng: 126.42 }));
      jump = Math.max(jump, distanceM(prev, s) - v / 3.6);
      if (s.real && firstReal === null) firstReal = t - 70;
    }
    prev = s;
  }
  expect(worst).toBeLessThan(far);
  expect(jump).toBeLessThan(far);
  expect(firstReal).toBeLessThanOrEqual(sec);
});

const at = (over) => ({ me: { lat: 33.2605, lng: 126.4, accuracy: 6, place: null, status: 'vehicle', speedKmh: 40, updatedAt: t0, ...over } });
const drive = trackCars({}, at(), t0);
test('집 앞에 잠깐 선 차는 집으로 끌려가지 않고, 1분 넘게 서 있으면 집에 모인다', () => {
  const stop = at({ place: { id: 'h' }, status: 'still', speedKmh: 0, updatedAt: t0 + 10_000 });
  const soon = inCar(trackCars(drive, stop, t0 + 10_000));
  expect(soon).toEqual(['me']);
  expect(gatherAtPlaces(stop, [home], soon).me.lat).toBe(33.2605);
  const later = inCar(trackCars(drive, stop, t0 + 61_000));
  expect(later).toEqual([]);
  expect(gatherAtPlaces(stop, [home], later).me).toMatchObject({ lat: 33.26, settled: true });
});
test('막힌 길에서는 3분까지 차 그대로고, 내려서 걸으면 30m 만에 얼굴로 돌아온다', () => {
  const still = (sec) => trackCars(drive, at({ status: 'still', speedKmh: 0, updatedAt: t0 + sec * 1000 }), t0 + sec * 1000);
  expect(inCar(still(175))).toEqual(['me']);
  expect(inCar(still(181))).toEqual([]);
  const walk = (m) => trackCars(still(20), at({ lat: 33.2605 + m * M, status: 'walk', speedKmh: 4.5, updatedAt: t0 + 40_000 }), t0 + 40_000);
  expect(inCar(walk(12))).toEqual(['me']);
  expect(inCar(walk(33))).toEqual([]);
  // 걷다가 차 옆으로 되돌아와도 아직 탄 것은 아니다
  expect(inCar(trackCars(walk(33), at({ status: 'walk', speedKmh: 4, updatedAt: t0 + 60_000 }), t0 + 60_000))).toEqual([]);
});
test('오래 섰던 차가 천천히 나가도 달리는 속도가 되기 전에 차로 보인다. 처음부터 뛰는 사람은 아니다', () => {
  const out = trackCars(drive, at({ status: 'still', speedKmh: 0 }), t0 + 600_000);
  expect(inCar(out)).toEqual([]);
  const slow = at({ status: 'walk', speedKmh: 10, updatedAt: t0 + 620_000 });
  expect(inCar(trackCars(out, slow, t0 + 620_000))).toEqual(['me']);
  expect(inCar(trackCars({}, slow, t0))).toEqual([]);
  expect(inCar(trackCars(out, { me: { ...slow.me, updatedAt: t0 + 32 * 60_000 } }, t0 + 32 * 60_000))).toEqual([]);
});
test.each([1, 2])("폰이 %d초마다 '정지'로 보내도 옮겨 간 거리로 안다: 걸어가면 얼굴로, 천천히 출발하면 차로, 껑충 뛴 자리는 모른 척", (gap) => {
  const run = (cars, from, secs, mps, jump = 0) => {
    let m = from.m; let t = from.t;
    for (let i = 0; i < secs / gap; i++) { t += 1000 * gap; m += mps * gap; if (jump && i === 2) m += jump; cars = trackCars(cars, at({ lat: 33.2605 + m * M, status: 'still', speedKmh: 0, live: true, fixAt: t, updatedAt: t }), t); }
    return [cars, { m, t }];
  };
  const [stop, p] = run(drive, { m: 0, t: t0 }, 30, 0);
  const [walked, q] = run(stop, p, 35, 1.3);
  expect(inCar(walked)).toEqual([]);
  expect(inCar(run(stop, p, 90, 0)[0])).toEqual(['me']);
  const [sat, r] = run(walked, q, 200, 0);
  expect(inCar(sat)).toEqual([]);
  expect(inCar(run(sat, r, 9, 3.2)[0])).toEqual(['me']);
  expect(inCar(run(sat, r, 12, 0, 45)[0])).toEqual([]);
  expect(inCar(run(sat, r, 60, 1.5)[0])).toEqual([]);
});
test('10분 섰던 차가 11km/h 로 천천히 나가도 몇 초 만에 따라온다. 건물 안에서 튀는 값에는 안 움직인다', () => {
  const ride = (speed, noise, acc) => {
    let st = null; let m = 0; const out = [];
    for (let t = 0; t < 660; t++) {
      const v = t < 30 ? 40 : t < 630 ? 0 : speed;
      m += v / 3.6;
      const s = steady(st, { lat: 33.25 + (m + noise(t)) * M, lng: 126.42, accuracy: acc, time: t0 + t * 1000 }, t >= 30 && t < 630 ? 0 : speed === 0 ? 5 : v);
      st = s.state;
      if (t >= 630) out.push({ gap: distanceM(s, { lat: 33.25 + m * M, lng: 126.42 }), real: s.real });
    }
    return out;
  };
  const go = ride(11, (t) => Math.sin(t * 1.7) * 1.5, 8);
  expect(go.findIndex((x) => x.real)).toBeLessThan(7);
  expect(Math.max(...go.map((x) => x.gap))).toBeLessThan(18);
  expect(ride(0, (t) => Math.sin(t * 0.9) * 12, 18).some((x) => x.real)).toBe(false);
});
