import { expect, test } from 'vitest';
import { FACE_TABS, faceStyle } from '../../src/services/faces.js';

const of = (id) => FACE_TABS.find((t) => t.id === id).faces;
test('얼굴 99개가 남자·여자·어르신에 한 번씩 들어 있다', () => {
  const all = [...of('men'), ...of('women'), ...of('elder')].sort((a, b) => a - b);
  expect(all).toEqual(of('all'));
  expect(all).toHaveLength(99);
});
test('그림 자리', () => {
  expect(faceStyle(1).backgroundPosition).toBe('0% 0%');
  expect(faceStyle(99).backgroundPosition).toMatch(/^88\.8+\d*% 100%$/);
});
