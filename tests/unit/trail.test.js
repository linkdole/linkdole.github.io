import { expect, test } from 'vitest';
import { cleanTel, showTel } from '../../src/services/sosTel.js';
import { TRAILS, pickTrail, trailHtml } from '../../src/services/trail.js';

const home = [{ lat: 33.5, lng: 126.5 }];
test('꼬리: 고른 것, 셋이 한 차면 다이아몬드, 집에 가면 금덩이', () => {
  expect(TRAILS).toHaveLength(11);
  expect(pickTrail({}, 1, home)).toBe('fire');
  expect(pickTrail({ trail: 'paw' }, 2, home)).toBe('paw');
  expect(pickTrail({ trail: 'paw' }, 3, home)).toBe('diamond');
  expect(pickTrail({ trail: 'paw', trip: { lat: 33.5, lng: 126.5 } }, 1, home)).toBe('gold');
  expect(pickTrail({ trail: 'paw', trip: { lat: 33.6, lng: 126.5 } }, 1, home)).toBe('paw');
  expect(pickTrail({ trail: 'paw', trailFun: false }, 4, home)).toBe('paw');
});
test('남이 저장한 이상한 값은 그림 주소로 쓰지 않는다', () => {
  expect(trailHtml('"><script>')).toBe(trailHtml('fire'));
});
test('SOS 번호', () => {
  expect([cleanTel(' 010-1234 5678'), showTel('01012345678'), showTel('050-6520-0440'), showTel('112'), showTel('021234567')]).toEqual(['01012345678', '010-1234-5678', '050-6520-0440', '112', '02-123-4567']);
});
