import { expect, test } from 'vitest';
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { mapStyle } from '../../src/mapStyle.js';
import { addGone, goneFrom } from '../../src/services/gonePlaces.js';

const g = (name, at, more) => ({ name, lat: 33.5, lng: 126.5, at, ...more });
test('가족이 뺀 곳을 모으고, 나중에 되돌리면 다시 보인다', () => {
  const names = (m) => goneFrom(m).map((x) => x.name);
  expect(names([])).toEqual(['신시가지주유소']);
  expect(names([{ gone: [g('옛가게', 1)] }, { gone: [g('옛가게', 2, { back: true })] }])).toEqual(['신시가지주유소']);
  expect(names([{ gone: [g('신시가지주유소', 5, { lat: 33.248, lng: 126.519, back: true })] }])).toEqual([]);
  expect(names([{ gone: ['이상한 값', { name: 3 }] }, {}])).toEqual(['신시가지주유소']);
  expect(goneFrom([{ gone: [g('GS25', 1), g('GS25', 2, { lat: 33.6 })] }])).toHaveLength(3); // 이름이 같아도 다른 곳
  expect(addGone([g('옛가게', 1)], g('옛가게', 2))).toHaveLength(1);
});
test('뺀 곳이 있어도 지도 규칙이 올바르다', () => {
  for (const sat of [false, true]) expect(validateStyleMin(mapStyle('day', sat, goneFrom([])))).toEqual([]);
});

test('지도에서 그 자리의 그 이름만 빠진다', () => {
  const layer = mapStyle('day', true, goneFrom([])).layers.find((l) => l.id === 'poi-3');
  const shown = (name, lng, lat) => {
    const n = 2 ** 14;
    const [x, y] = [((lng + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n];
    const canonical = { z: 14, x: Math.floor(x), y: Math.floor(y) };
    const at = { x: Math.round((x % 1) * 8192), y: Math.round((y % 1) * 8192) };
    return featureFilter(layer.filter, 'layers[0].filter').filter({ zoom: 17 }, { type: 1, properties: { name, class: 'fuel' }, geometry: [[at]] }, canonical);
  };
  expect(shown('신시가지주유소', 126.518, 33.2482)).toBe(false);
  expect(shown('다른주유소', 126.518, 33.2482)).toBe(true);
  expect(shown('신시가지주유소', 129.17, 35.17)).toBe(true); // 다른 고장의 같은 이름
});
