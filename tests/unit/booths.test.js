import { expect, test } from 'vitest';
import { BOOTHS } from '../../src/services/booths.js';

test('이동식 부스 열여덟 곳, 모두 제주 안', () => {
  expect(BOOTHS.length).toBe(18);
  for (const b of BOOTHS) { expect(b.lat > 33.1 && b.lat < 33.6 && b.lng > 126.1 && b.lng < 127, b.id).toBe(true); expect([40, 50, 60, 70, 80]).toContain(b.limit); }
});
