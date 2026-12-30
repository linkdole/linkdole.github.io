import { expect, test } from 'vitest';
import { rideGroups } from '../../src/services/rides.js';
import { fromNative, withSelf } from '../../src/services/selfFix.js';

const now = 1_800_000_000_000;
const M = 1 / 111195;
const car = (m, over = {}) => ({ lat: 33.25 + m * M, lng: 126.5, speedKmh: 30, status: 'vehicle', heading: 0, updatedAt: now, ...over });

test('같은 차: 올라온 때가 10초 달라 80m 벌어져도 하나로', () => {
  expect(rideGroups({ a: car(0), b: car(-83, { updatedAt: now - 10_000 }), c: car(15, { updatedAt: now - 4000 }) }, now)).toEqual([['a', 'b', 'c']]);
});
test('다른 차: 멀리 있거나 반대로 가면 묶지 않는다', () => {
  expect(rideGroups({ a: car(0), b: car(400) }, now)).toEqual([]);
  expect(rideGroups({ a: car(0), b: car(20, { heading: 180 }) }, now)).toEqual([]);
});
test('신호에 멈춰도 풀지 않고, 내려서 멀어지면 푼다', () => {
  const stop = { status: 'still', speedKmh: 0, heading: null };
  expect(rideGroups({ a: car(0, stop), b: car(30, stop) }, now, [['a', 'b']])).toEqual([['a', 'b']]);
  expect(rideGroups({ a: car(0, stop), b: car(300, stop) }, now, [['a', 'b']])).toEqual([]);
  expect(rideGroups({ a: car(0, stop), b: car(30, stop) }, now)).toEqual([]);
});
test('집에 모인 사람·연결 끊긴 사람은 차로 보지 않는다', () => {
  expect(rideGroups({ a: car(0), b: car(0, { settled: true }), c: car(0, { updatedAt: now - 200_000 }) }, now)).toEqual([]);
});
test('내 위치: 방금 잡은 것이 더 새것일 때만 덮는다', () => {
  const f = fromNative({ lat: 33.3, lng: 126.6, accuracy: 6, speed: 8.33, heading: 91.6, time: now });
  expect(f).toMatchObject({ speedKmh: 30, status: 'vehicle', heading: 92 });
  const l = { me: car(0, { updatedAt: now - 5000, battery: 80, place: null }), x: car(0) };
  expect(withSelf(l, 'me', f).me).toMatchObject({ lat: 33.3, battery: 80, updatedAt: now });
  expect(withSelf(l, 'me', { ...f, updatedAt: now - 9000, speedKmh: 0, status: 'still' }).me).toMatchObject({ lat: 33.25, speedKmh: 0, status: 'still' }); // 자리는 서버 것, 속도는 내 폰 것
  expect(withSelf(l, 'me', { ...f, lat: 33.2501, lng: l.me.lng, updatedAt: now - 9000, speedKmh: 0, status: 'still' }).me).toMatchObject({ lat: 33.2501, updatedAt: now - 5000 }); // 가만히 있으면 번갈아 쓰지 않는다
  expect(withSelf(l, 'me', { ...f, updatedAt: now - 90_000 })).toBe(l);
  expect(withSelf({ x: car(0) }, 'me', f).me).toBeUndefined();
});
