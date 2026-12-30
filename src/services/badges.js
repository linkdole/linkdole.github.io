import { monster } from './monsters.js';

/** 몬스터 열 마리마다 배지 하나. 그 열 마리 안에 희귀가 셋 있으면 같은 배지에 별이 붙는다 */
export const EACH = 10;
export const RARES = 3;
const TONES = [['#ffb067', '#d9691f'], ['#a5d16f', '#3f8f2e'], ['#c9a3da', '#6f4f7f'], ['#ffdf7a', '#d79a00'], ['#f59a8c', '#c0392b'], ['#e7bd94', '#8f5a31']];
/** n번째 배지의 모습. 번호마다 다른 몬스터가 들어간다 */
export function badgeOf(n) {
  let id = 1000 + ((n * 37) % 278);
  if (!monster(id)) id += 1;
  return { n, id, name: `${monster(id).name} 배지`, tone: TONES[(n - 1) % TONES.length], shape: (n - 1) % 5 };
}
/** 다 채운 개수와 지금 채우는 배지 (순수 함수). mon 은 readMon 의 결과 */
export function badgeState(mon) {
  const done = Math.floor(mon.total / EACH);
  return { done, now: mon.total - done * EACH, rares: mon.bd.r, stars: new Set(mon.bd.s), next: badgeOf(done + 1) };
}

/** 걸음 배지: 이번 달에 걸은 만큼. 달마다 새로 채운다. at = 그림 칸 (rank/walk.webp) */
export const WALKS = [[500, '새싹'], [1000, '운동화'], [3000, '깃발'], [5000, '우승컵'], [10_000, '별'], [15_000, '산'], [30_000, '로켓'], [50_000, '다이아']].map(([goal, name], i) => ({ goal, name: `${name} 배지`, id: `w${goal}`, sheet: 'walk', at: i, i }));
export const man = (n) => (n >= 10_000 ? `${(Math.round(n / 1000) / 10).toLocaleString('ko-KR')}만` : n.toLocaleString('ko-KR'));
/** 지금 채우는 배지와 그 안에서의 진행 (순수 함수). 다 모았으면 next 가 없다 */
export function walkState(steps) {
  const next = WALKS.find((w) => steps < w.goal);
  return { done: WALKS.filter((w) => steps >= w.goal).length, next, rate: next ? steps / next.goal : 1, left: next ? next.goal - steps : 0 };
}
/** 지난번에 본 뒤로 새로 받은 배지 (순수 함수). seen: { m: 달, w: 이번 달 개수, s: [받은 배지 번호] } */
export function newStamps(seen, walk) {
  const w = walkState(walk.month).done;
  const [w0, s0] = [seen?.m === walk.m ? seen.w : 0, seen?.s || []];
  const ids = walk.got.map((f) => f.id);
  return { seen: { m: walk.m, w: Math.max(w, w0), s: [...new Set([...s0, ...ids])] }, fresh: [...WALKS.slice(w0, w), ...walk.got.filter((f) => !s0.includes(f.id))] };
}
