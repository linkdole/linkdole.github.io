import { expect, test } from 'vitest';
import { gatherAtPlaces, together } from '../../src/services/insights.js';

const now = 1_800_000_000_000;
const home = { id: 'h', name: '우리집', lat: 33.2553, lng: 126.5145, radius: 100 };
const at = (dLat, over = {}) => ({ lat: home.lat + dLat, lng: home.lng, accuracy: 60, status: 'still', speedKmh: 0, place: { id: 'h', since: now }, updatedAt: now, ...over });
const people = ['a', 'b', 'c'].map((id) => ({ id, sharing: true }));

test('같은 집에 있으면 90m 어긋나도, 2km/h 로 흔들려도 한자리에 모인다', () => {
  const l = gatherAtPlaces({ a: at(0.0002, { speedKmh: 2, status: 'walk' }), b: at(-0.0008), c: at(-0.0008, { accuracy: 95 }) }, [home]);
  for (const id of ['a', 'b', 'c']) expect([l[id].lat, l[id].lng, l[id].speedKmh]).toEqual([home.lat, home.lng, 0]);
  expect(together(people, l, now)[0]).toMatchObject({ ids: ['a', 'b', 'c'], placeId: 'h', settled: true });
});
test('걸어 나가거나 차를 타거나 집 밖이면 실제 자리 그대로', () => {
  const src = { a: at(0.0005, { speedKmh: 5, status: 'walk' }), b: at(0.0005, { speedKmh: 30, status: 'vehicle' }), c: at(0.003, { place: null }) };
  expect(gatherAtPlaces(src, [home])).toEqual(src);
});
