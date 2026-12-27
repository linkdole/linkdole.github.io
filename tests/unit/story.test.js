import { expect, test } from 'vitest';
import { pickPage, shortIntro } from '../../src/services/poi.js';

const page = (title, lat, lon) => ({ title, extract: '글.', coordinates: [{ lat, lon }] });
test('이름과 자리가 맞는 글만 고른다', () => {
  const p = { name: '천지연폭포', lat: 33.2469, lng: 126.5544 };
  expect(pickPage([page('천제연폭포', 33.2525, 126.4170), page('천지연 폭포 (제주)', 33.2470, 126.5545)], p).title).toBe('천지연 폭포 (제주)');
  expect(pickPage([page('천지연폭포', 37.5, 127)], p)).toBe(null);
  expect(pickPage([page('서귀포시', 33.2470, 126.5545)], p)).toBe(null);
});
test('좌표가 없는 글은 같은 시·군일 때만 고른다', () => {
  const p = { name: '용두암', lat: 33.5161, lng: 126.5119 };
  const x = [{ title: '용두암', extract: '용두암은 제주특별자치도 제주시 용담동 바닷가의 바위이다.' }];
  expect(pickPage(x, p, '제주시 용담이동 근처')).toBe(x[0]);
  expect(pickPage(x, p, '부산광역시 수영구')).toBe(null);
  expect(pickPage(x, p)).toBe(null);
});
test('두 문장쯤으로 줄인다', () => {
  expect(shortIntro('성산일출봉(城山日出峰)은 오름이다. 높이는 182.0m이다. ' + '가'.repeat(150) + '.')).toBe('성산일출봉은 오름이다. 높이는 182.0m이다.');
});
