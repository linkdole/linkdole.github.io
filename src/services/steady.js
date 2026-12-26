import { distanceM } from './geo.js';

/**
 * 가만히 있을 때 GPS 가 이리저리 튀는 것을 잡아 준다 (순수 함수. 앱이 닫혀 있을 때도 같은 것을 쓴다).
 * 멈춰 있는 동안의 값을 오차가 작은 것일수록 무겁게 쳐서 평균 내고, 혼자 튄 값은 버린다. 움직이면 바로 실제 값을 쓴다.
 * @param prev  앞서 돌려준 state (없으면 null)
 * @returns { state, lat, lng, accuracy }
 */
export function steady(prev, fix, speedKmh) {
  const acc = Math.max(4, fix.accuracy || 50);
  const raw = { state: null, lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy };
  // 실내에서는 가만히 있어도 1~3km/h 로 잡힌다
  if (speedKmh >= (acc > 20 ? 3 : 1.5)) return raw;
  const w = 1 / (acc * acc);
  const start = { ...raw, state: { lat: fix.lat, lng: fix.lng, w, best: acc, odd: 0 } };
  if (!prev) return start;
  const d = distanceM(prev, fix);
  if (d > Math.max(20, acc + prev.best)) {
    // 멀리 옮겨 간 것이 뚜렷하거나 세 번 이어지면 진짜 움직인 것이다
    if (d > 100 + acc || prev.odd >= 2) return start;
    return { state: { ...prev, odd: prev.odd + 1 }, lat: prev.lat, lng: prev.lng, accuracy: prev.best };
  }
  const k = w / (prev.w + w);
  const next = {
    lat: prev.lat + (fix.lat - prev.lat) * k, lng: prev.lng + (fix.lng - prev.lng) * k,
    w: Math.min(prev.w + w, 30 * w, 1 / 4), best: Math.min(prev.best, acc), odd: 0,
  };
  return { state: next, lat: next.lat, lng: next.lng, accuracy: next.best };
}
