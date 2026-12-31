import { expect, test } from 'vitest';
import { addDay, daysLeft, dropDay, familyDays, leftText, titleOf } from '../../src/services/days.js';
import { airOf, wetNews } from '../../src/services/weather.js';

const at = (y, m, d, h = 9) => new Date(y, m - 1, d, h).getTime();
test('양력: 오늘, 지난 날은 내년, 2월 29일은 평년에 28일', () => {
  expect(daysLeft({ m: 1, d: 1 }, at(2026, 12, 31, 23))).toBe(1);
  expect(daysLeft({ m: 1, d: 1 }, at(2027, 1, 1, 0))).toBe(0);
  expect(daysLeft({ m: 12, d: 30 }, at(2026, 12, 31))).toBe(364);
  expect(daysLeft({ m: 2, d: 29 }, at(2027, 2, 27))).toBe(1);
});
test('음력: 설날과 추석, 그믐', () => {
  expect(daysLeft({ m: 1, d: 1, lunar: true }, at(2027, 2, 1))).toBe(6); // 2027-02-07
  expect(daysLeft({ m: 8, d: 15, lunar: true }, at(2027, 9, 15))).toBe(0);
  for (let m = 1; m <= 12; m++) expect(daysLeft({ m, d: 30, lunar: true }, at(2027, 1, 1))).toBeGreaterThanOrEqual(0);
});
test('가족이 적은 것을 모으고, 이상한 값은 버린다', () => {
  const d = (o) => ({ id: 'a', kind: 'birth', name: '정민', m: 1, d: 12, ...o });
  const list = familyDays([{ id: 'x', nickname: '아빠', days: [d(), d({ id: 'b', m: 13 }), d({ id: 'c', kind: '<img>' })] }, { id: 'y', nickname: '엄마', days: [d({ id: 'z' }), d({ id: 'w', kind: 'wed', name: '', m: 1, d: 2 })] }, { id: 'q', days: 'x' }], at(2026, 12, 31));
  expect(list.map(titleOf)).toEqual(['결혼기념일', '정민 생일']);
  expect(leftText(list[1].left)).toBe('D-12');
  expect(dropDay(addDay(undefined, d()), 'a')).toEqual([]);
});
test('미세먼지는 나쁜 쪽으로, 비 소식', () => {
  expect(airOf(10, 90).step).toBe(2);
  expect(airOf(undefined, undefined)).toBe(null);
  const now = at(2027, 1, 1, 13);
  const hours = Array.from({ length: 14 }, (_, i) => ({ at: now + i * 3600_000, kind: i >= 2 && i < 5 ? 'rain' : 'cloud', chance: i >= 2 && i < 5 ? 80 : 10, mm: i >= 2 && i < 5 ? 1 : 0 }));
  expect(wetNews({ kind: 'cloud', hours }, now)).toEqual({ soon: true, text: '오후 3시쯤 비가 옵니다. 우산 챙기세요' });
  expect(wetNews({ kind: 'rain', hours }, now + 2.5 * 3600_000).text).toBe('비는 저녁 6시쯤 그칩니다');
  const twice = hours.map((h, i) => (i === 9 ? { ...h, kind: 'rain', chance: 90, mm: 1 } : h));
  expect(wetNews({ kind: 'rain', hours: twice }, now + 2.5 * 3600_000).text).toBe('비가 저녁 6시쯤 그쳤다가 저녁 10시쯤 다시 옵니다');
  expect(wetNews({ kind: 'cloud', hours }, now + 6 * 3600_000).soon).toBe(false);
});
