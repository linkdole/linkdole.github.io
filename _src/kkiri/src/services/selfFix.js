import { useSyncExternalStore } from 'react';
import { distanceM } from './geo.js';
import { statusFromSpeed } from './motion.js';
import { steady } from './steady.js';

/**
 * 내 폰이 방금 잡은 위치. 서버를 거치지 않아 1초마다 바뀐다.
 * 가족에게 보이는 위치(Firestore)는 몇 초에 한 번 올라가므로, 내 화면의 내 얼굴만 이것으로 그린다.
 */
let now = null;
const heard = new Set();
let calm = null;
export function setSelfFix(f) {
  const spot = f && steady(calm, f, f.speedKmh);
  calm = spot ? spot.state : null;
  // 제자리로 보았거나 실제로 옮겨 가지 않았으면, 폰이 속도를 말해도 믿지 않는다 (건물 안)
  now = f && { ...f, lat: spot.lat, lng: spot.lng, accuracy: spot.accuracy, ...(spot.real ? {} : { speedKmh: 0, status: 'still', heading: null }) };
  heard.forEach((x) => x());
}
export const selfFix = () => now;
export const onSelfFix = (fn) => { heard.add(fn); return () => heard.delete(fn); };
export const useSelfFix = () => useSyncExternalStore((x) => { heard.add(x); return () => heard.delete(x); }, () => now);

/** 네이티브가 준 값({ lat, lng, accuracy, speed(m/s), heading, time })을 화면 값으로 */
export function fromNative(f) {
  const speedKmh = Math.max(0, Math.round((f.speed ?? 0) * 36) / 10);
  const status = statusFromSpeed(speedKmh);
  return { lat: f.lat, lng: f.lng, accuracy: f.accuracy, speedKmh: status === 'still' ? 0 : speedKmh, status, heading: status === 'still' || f.heading == null ? null : Math.round(f.heading), updatedAt: f.time };
}

/** 올라간 내 위치 위에 방금 잡은 위치를 덮는다. 공유를 꺼 두었거나 서버 것이 더 새것이면 그대로 둔다 */
export function withSelf(locations, uid, fix) {
  const mine = locations[uid];
  if (!mine || !fix || (fix.accuracy || 0) > 100 || mine.updatedAt - fix.updatedAt > 60_000) return locations;
  // 서버 것이 조금 더 새것이어도 속도는 방금 폰이 잰 것이 맞다
  const live = { live: true, fixAt: fix.updatedAt, speedKmh: fix.speedKmh, status: fix.status, heading: fix.heading };
  // 가만히 있을 때 둘을 번갈아 쓰면 몇 m 다른 자리 사이를 오가며 얼굴이 떨린다. 가까우면 폰의 것을 그대로 둔다
  const calmly = fix.status === 'still' && mine.updatedAt - fix.updatedAt < 15_000 && distanceM(mine, fix) < 40;
  if (fix.updatedAt <= mine.updatedAt && !calmly) return { ...locations, [uid]: { ...mine, ...live } };
  return { ...locations, [uid]: { ...mine, ...fix, ...live, updatedAt: Math.max(mine.updatedAt, fix.updatedAt), rest: false } };
}
