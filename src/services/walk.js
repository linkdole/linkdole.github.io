import { distanceM } from './geo.js';
import { timeline } from './insights.js';
import { monthStart } from './month.js';
import { addDays, dayKey } from './time.js';

const STRIDE = 0.7; // 한 걸음 약 70cm
/** 하루 경로에서 걸은 거리(m) (순수 함수). 차로 간 것과 한자리에서 흔들린 위치는 뺀다 */
export function walkMeters(points) {
  let m = 0;
  for (const x of timeline(points, [])) {
    if (x.type !== 'move' || x.car) continue;
    for (let i = 1; i < x.points.length; i++) {
      const [a, b] = [x.points[i - 1], x.points[i]];
      const d = distanceM(a, b);
      const hours = (b.t - a.t) / 3600_000;
      if ((b.v || 0) < 15 && hours > 0 && d / 1000 / hours < 12) m += d;
    }
  }
  return m;
}
export const stepsOf = (m) => Math.round(m / STRIDE / 10) * 10;

const memo = new Map();
/** 이번 달과 오늘의 걸음. 지난 날은 이 폰에 적어 두고 다시 읽지 않는다 */
export function monthSteps(store, gid, uid, now = Date.now()) {
  const key = `kkiri.walk.${gid}.${uid}`;
  const old = memo.get(key);
  if (old && now - old.at < 60_000) return old.value;
  const value = (async () => {
    const [month, today, yesterday] = [dayKey(monthStart(now)), dayKey(now), dayKey(addDays(now, -1))];
    let days = {};
    try { const was = JSON.parse(localStorage.getItem(key)); if (was?.month === month) days = was.days; } catch { /* 새로 읽는다 */ }
    const need = [];
    for (let d = monthStart(now); d <= now; d = addDays(d, 1)) { const k = dayKey(d); if (!(k in days) || k === today || k === yesterday) need.push(k); }
    const got = await Promise.all([need.slice(0, 16), need.slice(16)].filter((l) => l.length).map((l) => store.readTracks(gid, uid, l)));
    const tracks = Object.assign({}, ...got);
    for (const k of need) days[k] = Math.round(walkMeters(tracks[k] || []));
    try { localStorage.setItem(key, JSON.stringify({ month, days })); } catch { /* 다음에 또 읽는다 */ }
    return { month: stepsOf(Object.values(days).reduce((a, b) => a + b, 0)), today: stepsOf(days[today] || 0) };
  })();
  memo.set(key, { at: now, value });
  value.catch(() => memo.delete(key));
  return value;
}
