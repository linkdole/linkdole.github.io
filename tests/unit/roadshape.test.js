import { expect, test } from 'vitest';
import { makeNet, shapeTrack } from '../../src/services/roadShape.js';

const at = (x, y) => ({ lng: 126.5 + x / 93000, lat: 33.25 + y / 111195 });
const link = (...p) => ({ pts: p.map(([x, y]) => at(x, y)) });
// 동쪽으로 600m, 북쪽으로 600m 꺾이는 길과, 그 옆에 거꾸로 가는 길
const net = makeNet([link([0, 0], [600, 0]), link([600, 0], [600, 600]), link([600, 600], [0, 600]), link([600, 0], [1200, 0])]);
const p = (x, y, t, v = 50) => ({ ...at(x, y), t: t * 1000, v, s: v ? 'vehicle' : 'still' });
const m = (q) => [Math.round((q.lng - 126.5) * 93000), Math.round((q.lat - 33.25) * 111195)];

test('차로 간 길은 모퉁이를 돌아 도로에 맞는다', () => {
  const s = shapeTrack([p(300, 9, 0), p(594, 300, 40)], net).map((q) => [...m(q), q.t]);
  expect(s.map(([x, y]) => [x, y])).toEqual([[300, 0], [600, 0], [600, 300]]);
  expect(s[1][2]).toBeGreaterThan(18_000);
  expect(s[1][2]).toBeLessThan(22_000);
});
test('걷기, 도로가 없는 곳, 너무 멀리 끊긴 곳은 그대로 둔다', () => {
  const walk = [p(300, 9, 0, 4), p(594, 300, 400, 4)];
  expect(shapeTrack(walk, net)).toEqual(walk);
  const off = [p(300, 200, 0), p(200, 300, 20)];
  expect(shapeTrack(off, net)).toEqual(off);
  expect(shapeTrack([p(300, 0, 0), p(600, 300, 1500)], net).length).toBe(2);
  expect(shapeTrack([], net)).toEqual([]);
});
test('일방통행을 거슬러 잇지 않는다', () => {
  expect(shapeTrack([p(600, 300, 0), p(300, 0, 40)], net).length).toBe(2);
});
