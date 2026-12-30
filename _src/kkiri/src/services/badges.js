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

/** 걸음 배지: 이번 달에 걸은 만큼. 달마다 새로 채운다 */
export const WALKS = [10_000, 30_000, 50_000, 100_000, 150_000];
export const man = (n) => (n >= 10_000 ? `${Math.round(n / 1000) / 10}만` : n.toLocaleString('ko-KR'));
