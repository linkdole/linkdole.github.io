import { expect, test } from 'vitest';
import { leadOf, nextStop, stopOld } from '../../src/services/stopped.js';

const now = 1_800_000_000_000;
const car = (ago, over) => ({ lat: 33, lng: 126, speedKmh: 29, status: 'vehicle', heading: 80, updatedAt: now - ago, ...over });
test('멈춰서 위치가 끊기면 속도를 지운다 (2026-12-30 연북로 녹화)', () => {
  const l = { me: car(6000, { live: true }), a: car(12_000), b: car(26_000), w: car(30_000, { status: 'walk', speedKmh: 4 }) };
  const s = stopOld(l, now);
  expect([s.me.speedKmh, s.a.speedKmh, s.b.speedKmh, s.w.speedKmh]).toEqual([29, 29, 0, 4]);
  expect(nextStop(l, now)).toBe(1000);
  expect(stopOld(l, now + 1000).me).toMatchObject({ speedKmh: 0, status: 'still', heading: null });
  // 서버에 올린 때가 새것이어도 폰이 마지막으로 잰 때로 센다
  expect(stopOld({ me: car(0, { live: true, fixAt: now - 8000 }) }, now).me.speedKmh).toBe(0);
  expect(nextStop({ a: car(0, { status: 'still', speedKmh: 0 }) }, now)).toBe(null);
});
test('같은 차에서는 내 폰의 속도를 쓴다', () => {
  expect(leadOf([car(0), car(3000, { live: true, speedKmh: 0 })]).speedKmh).toBe(0);
  expect(leadOf([car(9000), car(1000, { speedKmh: 40 })]).speedKmh).toBe(40);
});
