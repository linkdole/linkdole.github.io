import { expect, test } from 'vitest';
import { selfFix, setSelfFix } from '../../src/services/selfFix.js';
import { steady } from '../../src/services/steady.js';
import { stopOld } from '../../src/services/stopped.js';

const M = 1 / 111195;
const now = 1_800_000_000_000;
const at = (n, t, speedKmh, accuracy = 14) => ({ lat: 33.25 + n * M, lng: 126.42, accuracy, speedKmh, time: now + t * 1000 });
const feed = (list) => { let st = null; return list.map((f) => { const s = steady(st, f, f.speedKmh); st = s.state; return s.real; }); };
const secs = (n) => [...Array(n).keys()];

test('건물 안: 제자리인데 폰이 속도를 말하면 믿지 않는다', () => {
  expect(feed(secs(120).map((t) => at((t % 7) - 3, t, 4 + (t % 5) * 6))).some(Boolean)).toBe(false);
});
test('건물 안: 자리가 한 번 껑충 뛰어도 속도로 치지 않는다', () => {
  expect(feed(secs(40).map((t) => at(t < 20 ? 0 : 60, t, t > 18 && t < 24 ? 28 : 3, 25))).some(Boolean)).toBe(false);
});
test('차는 바로, 걷기는 10초 남짓이면 나온다', () => {
  expect(feed(secs(60).map((t) => at(t * 14, t, 50, 6))).every(Boolean)).toBe(true);
  expect(feed(secs(60).map((t) => at(t * 1.2, t, 4.3, 6))).slice(15).every(Boolean)).toBe(true);
});
test('신호등에서 다시 출발하면 곧 나온다', () => {
  const r = feed(secs(100).map((t) => (t < 40 ? at(t * 12, t, 43, 6) : t < 80 ? at(480, t, 0, 6) : at(480 + (t - 80) * 9, t, 32, 6))));
  expect(r.slice(80).indexOf(true)).toBeLessThan(5);
});
test('내 얼굴에도 속도가 뜨지 않는다. 흐린 가족 속도도 지운다', () => {
  setSelfFix(null);
  secs(60).forEach((t) => { setSelfFix({ ...at(t % 5, t, 9), status: 'walk', updatedAt: now + t * 1000 }); });
  expect(selfFix()).toMatchObject({ speedKmh: 0, status: 'still', heading: null });
  const l = { a: { status: 'walk', speedKmh: 6, accuracy: 60, updatedAt: now }, b: { status: 'vehicle', speedKmh: 50, accuracy: 60, updatedAt: now } };
  expect(stopOld(l, now + 1000)).toMatchObject({ a: { speedKmh: 0, status: 'still' }, b: { speedKmh: 50 } });
});
