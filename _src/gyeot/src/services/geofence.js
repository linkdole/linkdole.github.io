import { distanceM } from './geo.js';

const signature = (p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)},${p.radius}`;

/**
 * 장소 도착/출발 판정 (순수 함수).
 * - 반경 경계에서 알림이 반복되지 않도록, 나갈 때는 여유 거리를 두고 2번 연속 확인한다.
 * - 장소를 막 등록했거나 위치·반경을 바꾼 직후 첫 판정은 상태만 기억하고 기록은 남기지 않는다.
 *
 * @param prev  { [placeId]: { inside, out, sig } }
 * @returns { state, events: [{ type: 'arrive'|'leave', place }] }
 */
export function evaluateGeofences(prev, places, fix) {
  const state = {};
  const events = [];
  for (const place of places) {
    const sig = signature(place);
    const before = prev[place.id]?.sig === sig ? prev[place.id] : null;
    const accuracy = fix.accuracy || 0;

    // 위치가 너무 부정확하면 이번 판정은 건너뛴다
    if (accuracy > Math.max(100, place.radius)) {
      if (before) state[place.id] = before;
      continue;
    }

    const d = distanceM(place, fix);
    if (!before) {
      state[place.id] = { inside: d <= place.radius, out: 0, sig };
      continue;
    }

    if (!before.inside) {
      const inside = d <= place.radius;
      if (inside) events.push({ type: 'arrive', place });
      state[place.id] = { inside, out: 0, sig };
      continue;
    }

    const margin = Math.min(50, Math.max(15, accuracy / 2));
    const out = d > place.radius + margin ? before.out + 1 : 0;
    if (out >= 2) {
      events.push({ type: 'leave', place });
      state[place.id] = { inside: false, out: 0, sig };
    } else {
      state[place.id] = { inside: true, out, sig };
    }
  }
  return { state, events };
}
