import { expect, test } from 'vitest';
import { declination, headingFrom, turn } from '../../src/services/compass.js';

test('눕혀 든 폰: 위쪽이 향하는 방향', () => {
  for (const [a, h] of [[0, 0], [270, 90], [180, 180], [90, 270]]) expect(Math.abs(turn(headingFrom(a, 0, 0), h))).toBeLessThan(0.01);
});
test('기울이거나 세워 들어도 같은 방향', () => {
  for (const b of [20, 45, 80, 95]) expect(Math.abs(turn(headingFrom(300, b, 0), 60))).toBeLessThan(0.01);
});
test('북쪽을 지나도 짧은 쪽으로 돈다', () => {
  expect(turn(350, 10)).toBe(20);
  expect(turn(10, 350)).toBe(-20);
});
test('제주는 바늘이 서쪽으로 치우친다', () => {
  expect(declination({ lat: 33.3, lng: 126.5 })).toBeCloseTo(-7.57, 1);
  expect(declination({ lat: 40.7, lng: -74 })).toBe(0);
});
