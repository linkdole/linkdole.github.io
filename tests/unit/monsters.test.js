import { expect, test } from 'vitest';
import { catchOne, hiddenWhy, isLost, miss, MONSTERS, monstersAround, monthOf, readMon, tooFast } from '../../src/services/monsters.js';

const T = new Date(2026, 11, 30, 14).getTime();
test('세계 어디서나 나오고, 같은 때 같은 곳이면 가족에게 똑같다', () => {
  for (const [lat, lng] of [[33.25, 126.5], [47.92, 106.92], [35.68, 139.76], [-33.87, 151.2], [40.7, -74], [64.1, -21.9], [0, 0], [-0.0001, 179.9999]]) {
    const a = monstersAround({ lat, lng }, T);
    expect(a.length, `${lat},${lng}`).toBeGreaterThan(1);
    expect(a.length).toBeLessThan(18);
    const b = monstersAround({ lat: lat + 0.0004, lng }, T + 60_000);
    for (const x of a.filter((m) => m.m < 250)) expect(b.find((y) => y.key === x.key)).toMatchObject({ id: x.id, lat: x.lat, lng: x.lng });
  }
  const keys = (t) => monstersAround({ lat: 33.25, lng: 126.5 }, t).map((m) => m.id).join();
  expect(keys(T)).not.toBe(keys(T + 3 * 3600_000));
});
test('여러 종류가 고루 나오고 이름이 겹치지 않는다', () => {
  expect(new Set(MONSTERS.map((m) => m.name)).size).toBe(MONSTERS.length);
  const seen = [];
  for (let d = 0; d < 400; d++) seen.push(...monstersAround({ lat: 33.25, lng: 126.5 }, T + d * 3 * 3600_000));
  expect(new Set(seen.map((m) => m.id)).size).toBeGreaterThan(600);
  const rare = seen.filter((m) => m.rare).length / seen.length;
  expect(rare).toBeGreaterThan(0.05);
  expect(rare).toBeLessThan(0.11);
});
test('10km/h 이상이면 구경만 하고, 멈춘 뒤 1분이 지나야 잡힌다. 밤에는 쉰다', () => {
  const at = (speedKmh, now) => ({ speedKmh, status: speedKmh >= 15 ? 'vehicle' : 'walk', updatedAt: now });
  expect(tooFast(at(9, T), T)).toBe(false);
  expect(tooFast(at(10, T), T)).toBe(true);
  expect(hiddenWhy(at(40, T), T)).toBe(null);
  expect(tooFast(at(0, T + 30_000), T + 30_000)).toBe(true);
  expect(tooFast(at(0, T + 61_000), T + 61_000)).toBe(false);
  const night = new Date(2026, 11, 30, 23).getTime();
  expect(hiddenWhy(at(3, night), night)).toMatch('밤');
  expect(hiddenWhy(null, T)).toBeTruthy();
});
test('같은 자리는 한 번만 잡고, 달이 바뀌면 순위만 새로 센다', () => {
  const [x, y] = monstersAround({ lat: 33.25, lng: 126.5 }, T);
  const a = catchOne(null, x, T);
  expect(catchOne(a, x, T)).toBe(null);
  const b = catchOne(a, y, T);
  expect(readMon(b, T)).toMatchObject({ n: 2, total: 2, m: monthOf(T) });
  expect(readMon(b, T + 5 * 86400_000)).toMatchObject({ n: 0, total: 2 });
  expect(readMon({ all: { 0: 5, 99999: 1, 5: 'x', 6: 3 }, n: 'z', got: 7 }, T)).toMatchObject({ total: 3, n: 0, got: [] });
});
test('이번 달에 잡은 희귀 마릿수를 센다', () => {
  const [a, b] = MONSTERS.filter((m) => m.rare);
  const c = MONSTERS.find((m) => !m.rare);
  const m = monthOf(T);
  expect(readMon({ m, n: 6, all: { [a.id]: 3, [b.id]: 1, [c.id]: 2 } }, T).rares).toBe(4); // 따로 적기 전의 자료
  let x = catchOne({ m, n: 1, r: 0, all: { [c.id]: 1 } }, { key: '1.1.1', id: a.id }, T);
  x = catchOne(x, { key: '1.1.2', id: c.id }, T);
  expect(readMon(x, T)).toMatchObject({ n: 3, rares: 1 });
  expect(readMon(x, T + 5 * 86400_000)).toMatchObject({ n: 0, rares: 0 });
  expect(readMon(catchOne(x, { key: '9.1.1', id: c.id }, T + 5 * 86400_000), T + 5 * 86400_000)).toMatchObject({ n: 1, rares: 0 });
});
test('희귀를 세 번 놓치면 사라지고, 때가 바뀌면 잊는다', () => {
  expect([miss('5.1.1'), miss('5.1.1'), isLost('5.1.1'), miss('5.1.1'), isLost('5.1.1'), isLost('5.1.2')]).toEqual([2, 1, false, 0, true, false]);
  miss('6.1.1');
  expect(isLost('5.1.1')).toBe(false);
});
