import { expect, test } from 'vitest';
import { monthFacts, monthReady, monthStart, monthToShow } from '../../src/services/month.js';

const from = new Date(2026, 11, 1).getTime();
const H = 3600_000;
const D = 24 * H;
const at = (t, lat, lng) => ({ t, lat, lng, v: 0, s: 'still' });
const HOME = [33.25, 126.5];
const day = (d) => [at(from + d * D + 1 * H, ...HOME), at(from + d * D + 9 * H, ...HOME)];
test('집은 빼고 밖에서 함께 간 곳만', () => {
  const trip = (d, h, len, spot) => [at(from + d * D + h * H, ...spot), at(from + d * D + (h + len) * H - 60_000, ...spot), at(from + d * D + (h + len) * H, ...HOME)];
  const beach = [33.31, 126.62];
  const all = [...Array(20).keys()].flatMap(day);
  const a = [...all, ...trip(3, 12, 3, beach), ...trip(8, 13, 2, beach), ...trip(10, 12, 2, [33.4, 126.3])].sort((x, y) => x.t - y.t);
  const b = [...all, ...trip(3, 12, 3, beach), ...trip(8, 13, 2, beach)].sort((x, y) => x.t - y.t);
  const f = monthFacts({ tracks: { a, b }, places: [], from, until: from + 21 * D });
  expect(f.spots.length).toBe(1);
  expect(f.spots[0]).toMatchObject({ days: 2, who: ['a', 'b'] });
  expect(f.minutes).toBeGreaterThan(260);
  expect(f.minutes).toBeLessThan(320);
  expect(f.days).toBe(2);
});
test('혼자거나 기록이 없으면 빈 달', () => {
  expect(monthFacts({ tracks: { a: day(1), b: [] }, places: [], from, until: from + 9 * D })).toMatchObject({ spots: [], minutes: 0, days: 0 });
});
test('새 달 5일까지는 지난달을 보여 준다', () => {
  const t = (...x) => new Date(...x).getTime();
  expect(monthToShow(t(2027, 0, 3))).toBe(from);
  expect(monthToShow(t(2026, 11, 30))).toBe(from);
  expect(monthStart(from, 1)).toBe(t(2027, 0, 1));
  expect([t(2026, 11, 30, 9), t(2026, 11, 31), t(2027, 0, 5), t(2027, 0, 6), t(2026, 11, 20)].map(monthReady)).toEqual([true, true, true, false, false]);
});
