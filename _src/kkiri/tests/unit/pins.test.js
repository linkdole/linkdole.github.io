import { expect, test } from 'vitest';
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { PLACE_KINDS } from '../../src/config.js';
import { MAP_ICONS } from '../../src/mapIcons.data.js';
import { mapStyle } from '../../src/mapStyle.js';
import { addPin, asPin, pinIcon, pinsFrom, splitTraps, trapAt } from '../../src/services/pins.js';

const p = (id, at, more) => ({ id, name: '버거킹', kind: 'food', lat: 33.25, lng: 126.5, at, ...more });
test('가장 나중에 고친 것이 이기고, 빼면 사라진다', () => {
  expect(pinsFrom([{ pins: [p('a', 1)] }, { pins: [p('a', 2, { name: '새 이름' }), p('b', 1)] }]).map((x) => x.name)).toEqual(['버거킹', '새 이름']);
  expect(pinsFrom([{ pins: [p('a', 1)] }, { pins: [p('a', 2, { off: true })] }])).toEqual([]);
  expect(pinsFrom([{ pins: ['x', { id: 1 }, p('c', 1, { name: '가'.repeat(30) })] }, {}])).toEqual([]);
  expect(addPin([p('a', 1), p('b', 1)], p('a', 2))).toHaveLength(2);
});
test('새로 찍은 가게만 표시만으로 시작하고, 집은 표시만이 될 수 없다', () => {
  expect(asPin({ kind: 'food', fresh: true })).toBe(true);
  expect(asPin({ kind: 'food' })).toBe(false);
  expect(asPin({ kind: 'food', fresh: true, pin: false })).toBe(false);
  expect(asPin({ kind: 'school', fresh: true })).toBe(false);
  expect(asPin({ kind: 'home', pin: true })).toBe(false);
  expect(asPin({ kind: 'food', pin: true, cover: 'x' })).toBe(false);
});
test('그림이 모두 있고 지도 규칙이 올바르다', () => {
  for (const k of PLACE_KINDS) expect(MAP_ICONS[pinIcon(k.id)], k.id).toBeTruthy();
  for (const sat of [false, true]) expect(validateStyleMin(mapStyle('day', sat, [], [p('a', 1)]))).toEqual([]);
});

test('프랜차이즈는 파는 것으로 그림을 고른다', () => {
  const of = (n, k = 'food') => pinIcon(k, n);
  expect([of('버거킹'), of('교촌치킨 법환점'), of('도미노피자'), of('스타벅스', 'cafe'), of('던킨', 'cafe'), of('장수'), of('치킨마트 주유소', 'fuel')]).toEqual(['burger', 'chicken', 'pizza', 'cafe', 'donut', 'food', 'fuel']);
  for (const i of ['burger', 'chicken', 'pizza', 'ice', 'donut']) expect(MAP_ICONS[i]).toBeTruthy();
});

test('이동식 단속: 가까이 또 표시하면 같은 자리의 본 날만 바뀐다', () => {
  const a = trapAt([], { lat: 33.25, lng: 126.5, at: 1 }, 'n1');
  expect(a).toMatchObject({ id: 'n1', kind: 'cam' });
  expect(trapAt([a], { lat: 33.2503, lng: 126.5, at: 9 }, 'n2')).toMatchObject({ id: 'n1', lat: 33.25, at: 9 });
  expect(trapAt([a], { lat: 33.252, lng: 126.5, at: 9 }, 'n2').id).toBe('n2');
  expect(splitTraps(pinsFrom([{ pins: [a, p('b', 1)] }]))).toMatchObject({ shops: [{ id: 'b' }], traps: [{ id: 'n1' }] });
});

test('고정식: 제한 속도를 함께 두고, 이동식 자리를 고정식으로 바꿀 수 있다', () => {
  const a = trapAt([], { lat: 33.25, lng: 126.5, at: 1 }, 'n1');
  const b = trapAt([a], { lat: 33.25, lng: 126.5, at: 2, kind: 'camfix', limit: 60 }, 'n2');
  expect(b).toMatchObject({ id: 'n1', kind: 'camfix', limit: 60, name: '고정식 카메라' });
  const { traps, shops } = splitTraps(pinsFrom([{ pins: [a] }, { pins: [b, p('s', 1, { limit: 60 })] }]));
  expect(traps).toMatchObject([{ kind: 'camfix', limit: 60 }]);
  expect(shops[0].limit).toBeUndefined();
  expect(pinsFrom([{ pins: [{ ...b, limit: 999 }] }])[0].limit).toBeUndefined();
});
