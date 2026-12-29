import { NEAR_M } from '../config.js';
import { distanceM } from './geo.js';

const signature = (p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)},${p.radius}`;

/**
 * 장소 도착/출발 판정 (순수 함수).
 * - 반경 경계에서 알림이 반복되지 않도록, 나갈 때는 여유 거리를 두고 2번 연속 확인한다.
 * - 장소를 막 등록했거나 위치·반경을 바꾼 직후 첫 판정은 상태만 기억하고 기록은 남기지 않는다.
 *
 * - 차로 달리는 중에 반경을 지나가는 것은 도착이 아니다. 반경 안에서 느려지거나 멈췄을 때 도착으로 본다.
 * - 반경 끝에 걸친 위치 하나로는 도착으로 보지 않는다. 두 번 이어지거나 확실히 안쪽이어야 한다.
 * - '곧 도착'(near)은 멀리서 반경 밖 1km 안으로 들어올 때 한 번만. 다시 울리려면 300m 더 멀어졌다 와야 한다.
 *
 * @param prev  { [placeId]: { inside, out, sig, since, near } } (since = 그 장소에 머물기 시작한 시각)
 * @returns { state, events: [{ type: 'near'|'arrive'|'leave', place }] }
 */
export function evaluateGeofences(prev, places, fix, now = Date.now()) {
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
    const gap = d - place.radius;
    const near = gap <= (before?.near ? NEAR_M + 300 : NEAR_M);
    if (!before) {
      state[place.id] = { inside: d <= place.radius, out: 0, sig, since: now, near };
      continue;
    }

    if (!before.inside) {
      const seen = d <= place.radius && fix.status !== 'vehicle' ? (before.in || 0) + 1 : d <= place.radius + 15 ? before.in || 0 : 0;
      const inside = (seen >= 2 && seen > (before.in || 0)) || (seen === 1 && d <= place.radius - Math.min(place.radius * 0.4, accuracy));
      if (inside) events.push({ type: 'arrive', place });
      else if (near && before.near === false) events.push({ type: 'near', place });
      state[place.id] = { inside, in: inside ? 0 : seen, out: 0, sig, since: now, near };
      continue;
    }

    const margin = Math.min(50, Math.max(15, accuracy / 2));
    const out = d > place.radius + margin ? before.out + 1 : 0;
    if (out >= 2) {
      events.push({ type: 'leave', place });
      state[place.id] = { inside: false, out: 0, sig, since: now, near };
    } else {
      state[place.id] = { inside: true, out, sig, since: before.since || now, near };
    }
  }
  return { state, events };
}

/** 지금 머무는 장소 하나. 겹치면 반경이 작은(더 구체적인) 곳 */
export function currentStay(state, places) {
  const [place] = places.filter((p) => state[p.id]?.inside).sort((a, b) => a.radius - b.radius);
  return place ? { id: place.id, since: state[place.id].since } : null;
}
