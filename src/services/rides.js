import { distanceM } from './geo.js';

const apart = (a, b) => (a == null || b == null ? 0 : Math.abs(((b - a + 540) % 360) - 180));

/**
 * 한 차에 탄 가족 묶음: [[id, ...], ...].
 * 폰마다 위치가 올라오는 때가 달라 같은 차인데도 앞뒤로 벌어지므로, 그 시간 동안 갈 수 있는 거리까지는 같이 있는 것으로 본다.
 * before 는 바로 앞의 묶음: 신호에 걸려 멈춰도 가까이 있으면 풀지 않는다.
 */
export function rideGroups(locations, now, before = []) {
  const ids = Object.keys(locations).filter((id) => now - locations[id].updatedAt < 90_000 && !locations[id].settled);
  const was = (a, b) => before.some((g) => g.includes(a) && g.includes(b));
  const together = (a, b) => {
    const [p, q] = [locations[a], locations[b]];
    const d = distanceM(p, q);
    if (was(a, b) && d < 150) return true;
    if (p.status !== 'vehicle' || q.status !== 'vehicle') return false;
    const v = Math.max(p.speedKmh || 0, q.speedKmh || 0) / 3.6;
    const lag = Math.min(25, Math.abs(p.updatedAt - q.updatedAt) / 1000 + 5);
    return d < Math.min(500, 60 + v * lag) && apart(p.heading, q.heading) < 80;
  };
  const left = [...ids];
  const out = [];
  while (left.length) {
    const g = [left.shift()];
    for (let i = 0; i < left.length; i++) if (g.some((x) => together(x, left[i]))) { g.push(left.splice(i, 1)[0]); i = -1; }
    if (g.length > 1) out.push(g);
  }
  return out;
}
