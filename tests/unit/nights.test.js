import { expect, test } from 'vitest';
import { groupNights, nightSpots } from '../../src/services/nights.js';

const at = (d, h) => new Date(2026, 11, d, h).getTime();
const HOME = { lat: 33.5, lng: 126.5 };
const BUSAN = { lat: 35.1587, lng: 129.1604 };
test('밤새 멈춰 있던 자리를 잔 곳으로 본다', () => {
  const r = nightSpots([{ t: at(20, 19), ...HOME }, { t: at(21, 8), lat: 33.5005, lng: 126.5 }, { t: at(21, 20), ...BUSAN }, { t: at(22, 9), ...BUSAN }]);
  expect(r).toEqual({ 20261220: HOME, 20261221: BUSAN });
});
test('모르는 밤은 적지 않는다', () => {
  // 저녁에 앱이 끊기고 멀리서 다시 나타남 / 다음 점이 아직 없음 / 밤새 이동
  expect(nightSpots([{ t: at(20, 21), ...HOME }, { t: at(21, 9), lat: 33.52, lng: 126.5 }])).toEqual({});
  expect(nightSpots([{ t: at(20, 12), ...HOME }, { t: at(20, 21), ...HOME }])).toEqual({});
  expect(nightSpots(Array.from({ length: 13 }, (_, i) => ({ t: at(21, 0) + i * 1800_000, lat: 33.5 + i * 0.05, lng: 126.5 })))).toEqual({});
});
test('자정 넘어 들어와도 오래 잔 곳을 고르고, 주말 내내 집에 있어도 안다', () => {
  expect(nightSpots([{ t: at(20, 23), ...BUSAN }, { t: at(21, 2), ...BUSAN }, { t: at(21, 2) + 60_000, ...HOME }, { t: at(21, 10), ...HOME }])).toEqual({ 20261220: HOME });
  expect(Object.keys(nightSpots([{ t: at(18, 17), ...HOME }, { t: at(20, 15), ...HOME }]))).toEqual(['20261218', '20261219']);
});
test('자리별로 모으고 이름을 붙인다', () => {
  const g = groupNights([{ uid: 'a', day: '20261220', ...HOME }, { uid: 'b', day: '20261221', lat: 33.5003, lng: 126.5 }, { uid: 'a', day: '20261222', ...BUSAN }], [{ id: 'h', name: '우리집', kind: 'home', radius: 100, ...HOME }]);
  expect(g.map((x) => [x.name, x.count, x.who.join()])).toEqual([['우리집', 2, 'a,b'], [expect.stringContaining('부산'), 1, 'a']]);
});
