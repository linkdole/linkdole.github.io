import { expect, test } from 'vitest';
import { SHEET } from '../../src/components/SignArt.jsx';
import { readSigns } from '../../src/services/signs.js';

test('표지판 한 줄 읽기, 모르는 종류는 버린다', () => {
  const round = (l) => l.map((x) => ({ ...x, lng: Number(x.lng.toFixed(5)), lat: Number(x.lat.toFixed(5)) }));
  expect(round(readSigns('L,100,200\nH,5,6,2.8\nZ,1,1', 1265, 332))).toEqual([
    { icon: 'sign-left', order: 2, lng: 126.501, lat: 33.202 }, { icon: 'sign-height-2.8', order: 0, lng: 126.50005, lat: 33.20006 }]);
  expect(SHEET.length).toBe(10);
});
