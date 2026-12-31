import { expect, test } from 'vitest';
import { bossesAround, hiddenWhy, monstersAround } from '../../src/services/monsters.js';

test('2027년 첫날 0시부터 1시까지만 밤에도 나온다', () => {
  const why = (...d) => { const t = new Date(...d).getTime(); return hiddenWhy({ updatedAt: t }, t); };
  expect(why(2026, 11, 31, 23, 59)).toBeTruthy();
  expect(why(2027, 0, 1, 0, 0)).toBe(null);
  expect(why(2027, 0, 1, 0, 59)).toBe(null);
  expect(why(2027, 0, 1, 1, 0)).toBeTruthy();
  expect(why(2027, 0, 2, 0, 10)).toBeTruthy();
  expect(why(2028, 0, 1, 0, 10)).toBeTruthy();
  const t = new Date(2027, 0, 1, 0, 5).getTime();
  const spots = Array.from({ length: 30 }, (_, i) => ({ lat: 33.25 + i * 0.01, lng: 126.4 + i * 0.01 }));
  expect(spots.some((p) => monstersAround(p, t).some((m) => m.event))).toBe(true);
  expect(spots.flatMap((p) => bossesAround(p, t)).every((b) => b.event)).toBe(true);
});
