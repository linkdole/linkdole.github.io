import { distanceM } from './geo.js';
import { judge, metersOf, stepsOf } from './feats.js';
import { flights, timeline } from './insights.js';
import { BOSSES } from './monsters.js';
import { monthStart } from './month.js';
import { addDays, dayKey } from './time.js';

/** 하루 경로에서 걸은 거리(m)를 시간대별로 24칸, 끝에 비행기를 탔는지 (순수 함수). 차로 간 것과 한자리에서 흔들린 위치는 뺀다 */
export function dayWalk(points) {
  const out = Array(24).fill(0);
  for (const x of timeline(points, [])) {
    if (x.type !== 'move' || x.car) continue;
    for (let i = 1; i < x.points.length; i++) {
      const [a, b] = [x.points[i - 1], x.points[i]];
      const m = distanceM(a, b);
      const hours = (b.t - a.t) / 3600_000;
      if ((b.v || 0) < 15 && hours > 0 && m / 1000 / hours < 12) out[new Date(b.t).getHours()] += m;
    }
  }
  return [...out.map(Math.round), flights(points).length ? 1 : 0];
}
/**
 * 다 지난 날을 합쳐 둔 값(saved: { t: 미터, d: 거기까지의 날, c: 1천 걸음 넘은 날수 })에 그 뒤 날들을 더한다 (순수 함수)
 */
export function addUp(saved, days, today, yesterday) {
  const from = saved?.d || '';
  const after = Object.keys(days).filter((k) => k > from).sort();
  const settled = after.filter((k) => k !== today && k !== yesterday);
  const sum = (l) => l.reduce((n, k) => n + metersOf(days[k]), 0);
  const good = (l) => l.filter((k) => stepsOf(metersOf(days[k])) >= 1000).length;
  const num = (n) => (Number.isFinite(n) ? n : 0);
  const [t, c] = [num(saved?.t) + sum(settled), num(saved?.c) + good(settled)];
  const rest = after.filter((k) => !settled.includes(k));
  return { total: stepsOf(t + sum(rest)), good: c + good(rest), settled: settled.length > 0, t, d: settled.at(-1) || from, c };
}

const memo = new Map();
const KEEP = 60_000;
const MOST = 300; // 처음 셀 때 거슬러 보는 날수
/**
 * 오늘·이번 달·지금까지의 걸음. 지난 날은 이 폰에 적어 두고 다시 읽지 않는다.
 * 다 지난 날의 합계는 내 프로필(walk)에 붙여 두어, 폰을 바꾸거나 옛 경로가 지워져도 이어진다.
 */
export function readWalk(store, gid, me, now = Date.now()) {
  const key = `kkiri.walk.${gid}.${me.id}`;
  const old = memo.get(key);
  if (old && now - old.at < KEEP) return old.value;
  const value = (async () => {
    const [month, today, yesterday] = [dayKey(monthStart(now)), dayKey(now), dayKey(addDays(now, -1))];
    let days = {};
    try { days = JSON.parse(localStorage.getItem(key))?.days || {}; } catch { /* 새로 읽는다 */ }
    const joined = dayKey(Math.max(me.joinedAt || 0, addDays(now, -MOST)));
    const first = me.walk?.d ? [dayKey(monthStart(now, -1)), me.walk.d].sort()[0] : joined;
    const need = [];
    for (let i = 0; i <= MOST; i++) { const k = dayKey(addDays(now, -i)); if (k < first) break; if (days[k]?.length !== 25 || k === today || k === yesterday) need.push(k); }
    const packs = [];
    for (let i = 0; i < need.length; i += 16) packs.push(need.slice(i, i + 16));
    const tracks = Object.assign({}, ...await Promise.all(packs.map((l) => store.readTracks(gid, me.id, l))));
    for (const k of need) days[k] = dayWalk(tracks[k] || []);
    days = Object.fromEntries(Object.entries(days).filter(([k, v]) => k >= first && v?.length === 25));
    try { localStorage.setItem(key, JSON.stringify({ days })); } catch { /* 다음에 또 읽는다 */ }
    const all = addUp(me.walk, days, today, yesterday);
    const had = Array.isArray(me.walk?.got) ? me.walk.got.filter((x) => typeof x === 'string') : [];
    const pals = BOSSES.filter((b) => !b.solo && me.mon?.all?.[b.id]).length;
    const { got, left } = judge({ days, total: all.total, good: all.good, pals, won: me.raid?.won?.length || 0 }, had);
    if (all.settled || got.length > had.length) store.updateProfile(me.id, gid, { walk: { t: all.t, d: all.d, c: all.c, got: got.map((f) => f.id) } }).catch(() => {});
    const sum = Object.entries(days).reduce((n, [k, v]) => n + (k >= month ? metersOf(v) : 0), 0);
    return { month: stepsOf(sum), today: stepsOf(metersOf(days[today])), total: all.total, got, left, m: month };
  })();
  memo.set(key, { at: now, value });
  value.catch(() => memo.delete(key));
  return value;
}
