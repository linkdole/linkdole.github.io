import { expect, test } from 'vitest';
import { CAR_TABS, CARS, carHtml, carOf, inCars, seats, sharedCar, topSeats } from '../../src/services/cars.js';

const now = 1_800_000_000_000;
const at = (m, status, over = {}) => ({ lat: 33.25 + m / 111195, lng: 126.5, status, updatedAt: now, ...over });

test('고른 차, 안 고른 사람, 얼굴 그대로', () => {
  expect(carOf({ id: 'a', car: 5 })).toBe(5);
  expect(carOf({ id: 'a', car: 0 })).toBe(null);
  const n = carOf({ id: 'abc' });
  expect(n).toBeLessThanOrEqual(12);
  expect(CAR_TABS.flatMap((t) => t.cars)).toEqual(CARS);
  expect(CARS.every((c) => c.w && c.name)).toBe(true);
  expect(carOf({ id: 'abc' })).toBe(n);
});
test('같이 탄 차는 누가 앞에 와도 같다', () => {
  const [a, b, c] = [{ id: 'a' }, { id: 'b', car: 6 }, { id: 'c', car: 3 }];
  expect(sharedCar([a, b, c])).toBe(6);
  expect(sharedCar([c, b, a])).toBe(6);
  expect(sharedCar([{ id: 'a', car: 0 }, { id: 'b', car: 0 }])).toBe(null);
});
test('신호에 서도 차 그대로, 내려서 걷거나 오래 서면 얼굴로', () => {
  let s = inCars({}, { a: at(0, 'vehicle') }, now);
  expect(s.a).toBeTruthy();
  s = inCars(s, { a: at(10, 'still') }, now + 120_000);
  expect(s.a).toBeTruthy();
  expect(inCars(s, { a: at(10, 'still') }, now + 200_000).a).toBeUndefined();
  expect(inCars(s, { a: at(10, 'walk') }, now + 70_000).a).toBeUndefined();
  expect(inCars(s, { a: at(10, 'still', { settled: true }) }, now + 30_000).a).toBeUndefined();
  expect(inCars({}, { a: at(0, 'walk') }, now)).toEqual({});
});
test('자리는 네 사람까지, 모두 지붕 위', () => {
  for (const c of CARS) { expect(c.roof).toBeGreaterThan(0.3); expect(c.roof).toBeLessThan(0.7); expect(seats(c, 6)).toHaveLength(4); }
  expect(carHtml(1, [{ color: '#111111', html: 'x' }, { color: '#222222', html: 'y' }]).match(/pin-face/g)).toHaveLength(2);
});
test('위에서 본 차는 귀여운 차와 스포츠카만, 얼굴은 네 사람까지 차 안에', () => {
  expect(CARS.map((c) => Boolean(c.over))).toEqual(CARS.map((c) => c.id <= 24));
  for (const c of CARS.slice(0, 24)) for (const n of [1, 2, 3, 4, 6]) {
    const at = topSeats(c.over, n);
    expect(at).toHaveLength(Math.min(4, n));
    expect(at.every((s) => s.x - s.size / 2 >= -3 && s.x + s.size / 2 <= c.over.w + 3 && s.y > 10 && s.y < 72)).toBe(true);
  }
  expect(carHtml(1, [{ color: '#111111', html: 'x' }])).toContain('cars/top/1.webp');
  expect(carHtml(29, [{ color: '#111111', html: 'x' }])).toContain('cars/29.webp');
});
