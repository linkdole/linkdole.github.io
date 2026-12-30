import { expect, test } from 'vitest';
import { BOOTHS } from '../../src/services/booths.js';

test('이동식 단속 자리: 모두 제자리에 있고 번호가 겹치지 않는다', () => {
  const of = (k) => BOOTHS.filter((b) => b.id.startsWith(`booth-${k}-`));
  expect([of('jeju').length, of('busan').length]).toEqual([18, 265]);
  expect(new Set(BOOTHS.map((b) => b.id)).size).toBe(BOOTHS.length);
  for (const b of of('jeju')) expect(b.lat > 33.1 && b.lat < 33.6 && b.lng > 126.1 && b.lng < 127, b.id).toBe(true);
  for (const b of of('busan')) expect(b.lat > 34.95 && b.lat < 35.6 && b.lng > 128.7 && b.lng < 129.35, b.id).toBe(true);
  for (const b of BOOTHS) expect([30, 40, 50, 60, 70, 80, 100]).toContain(b.limit);
});
