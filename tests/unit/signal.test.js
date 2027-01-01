import { expect, test } from 'vitest';
import { inCars, justDrove, lastDrive } from '../../src/services/cars.js';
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

test('집 앞에 잠깐 선 차는 집으로 끌려가지 않고, 1분 넘게 서 있으면 집에 모인다', () => {
  const at = (over) => ({ me: { lat: 33.2605, lng: 126.4, accuracy: 6, place: { id: 'h' }, status: 'vehicle', speedKmh: 18, updatedAt: t0, ...over } });
  let drove = lastDrive({}, at());
  const stop = at({ status: 'still', speedKmh: 0, updatedAt: t0 + 10_000 });
  drove = lastDrive(drove, stop);
  const soon = gatherAtPlaces(stop, [home], justDrove(drove, t0 + 10_000));
  expect(soon.me.lat).toBe(33.2605);
  expect(Object.keys(inCars(inCars({}, at(), t0), soon, t0 + 10_000))).toEqual(['me']);
  expect(gatherAtPlaces(stop, [home], justDrove(drove, t0 + 61_000)).me).toMatchObject({ lat: 33.26, settled: true });
});
