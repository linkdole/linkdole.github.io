import { expect, test } from 'vitest';
import { addCup, atHome, cupEvent, cupRank, cupsAround, cupWinner, giftsDue, giveGift, GOAL, nextGift, readCups, skipCup, turnCups } from '../../src/services/cups.js';
import { reachOf } from '../../src/services/monsters.js';

const T = new Date(2027, 0, 2, 14).getTime();
const DAY = 86_400_000;
const sweep = (lat0, lng0) => { const seen = new Map(); for (let d = 0; d < 60; d++) for (let i = 0; i < 20; i += 3) for (let j = 0; j < 20; j += 3) for (const c of cupsAround({ lat: lat0 + i * 0.0045, lng: lng0 + j * 0.0045 }, T + d * DAY)) if (c.lat > lat0 && c.lat < lat0 + 0.09 && c.lng > lng0 && c.lng < lng0 + 0.09) seen.set(c.key, c); return [...seen.values()]; };
test('우리나라는 10%·2%, 외국은 15%·3%쯤 나온다', () => {
  const cells = (w) => 60 * 20 * 20 * w; // 칸 하나에 대략 한 자리
  const [home, away] = [sweep(33.3, 126.5), sweep(48.8, 2.3)];
  const rate = (l, k, w) => l.filter((c) => c.cup === k).length / cells(w);
  expect(rate(home, 1, 0.84)).toBeGreaterThan(0.085); expect(rate(home, 1, 0.84)).toBeLessThan(0.12);
  expect(rate(home, 2, 0.84)).toBeGreaterThan(0.013); expect(rate(home, 2, 0.84)).toBeLessThan(0.028);
  expect(rate(away, 1, 0.66)).toBeGreaterThan(0.125); expect(rate(away, 1, 0.66)).toBeLessThan(0.185);
  expect(atHome({ lat: 34.2, lng: 129.29 })).toBe(false);
  expect(atHome({ lat: 33.25, lng: 126.5 }) && atHome({ lat: 35.15, lng: 129.12 })).toBe(true);
  expect(reachOf(home[0], T)).toBe(80);
});
test('같은 날 같은 곳이면 가족에게 같고, 날이 바뀌면 달라진다', () => {
  const c = sweep(33.25, 126.5)[0];
  const day = new Date(Number(c.key.slice(1, 5)), Number(c.key.slice(5, 7)) - 1, Number(c.key.slice(7, 9)), 9).getTime();
  expect(cupsAround(c, day).some((x) => x.key === c.key)).toBe(true);
  expect(cupsAround({ lat: c.lat + 0.001, lng: c.lng }, day + 3600_000).find((x) => x.key === c.key)).toMatchObject({ lat: c.lat, lng: c.lng, cup: c.cup });
  expect(cupsAround(c, day + DAY).some((x) => x.key === c.key)).toBe(false);
});
test('1.5km 안의 컵이 거의 늘 보이고, 찻길이나 물이면 같은 칸의 다른 자리로 옮긴다. 바다에는 안 나온다', () => {
  const days = Array.from({ length: 200 }, (_, d) => cupsAround({ lat: 33.35, lng: 126.5 }, T + d * DAY));
  const mean = days.reduce((a, l) => a + l.length, 0) / 200;
  expect(mean).toBeGreaterThan(2.6); expect(mean).toBeLessThan(4.2);
  expect(days.filter((l) => !l.length).length).toBeLessThan(16);
  const [c] = days.find((l) => l.length);
  const t = new Date(Number(c.key.slice(1, 5)), Number(c.key.slice(5, 7)) - 1, Number(c.key.slice(7, 9)), 9).getTime();
  skipCup(c.key, c.i);
  const moved = cupsAround(c, t).find((x) => x.key === c.key);
  expect(moved.i).toBe(1); expect(moved.cup).toBe(c.cup); expect(moved.lat).not.toBe(c.lat); expect(moved.m).toBeLessThan(720);
  for (let d = 0; d < 60; d++) expect(cupsAround({ lat: 33.9, lng: 127.9 }, T + d * DAY)).toEqual([]);
});
const cup = (k, n) => ({ key: `c${n}`, cup: k });
test('하루 두 칸까지, 같은 자리는 한 번만', () => {
  const ev = { at: T - 1000, gave: {} };
  const a = addCup(undefined, cup(1, 1), ev, T);
  expect(addCup(a, cup(1, 1), ev, T + 1)).toBe(null);
  const b = addCup(a, cup(1, 2), ev, T + 2);
  expect(addCup(b, cup(1, 3), ev, T + 3)).toBe(null);
  expect(readCups(addCup(b, cup(2, 3), ev, T + DAY), ev, T + DAY)).toMatchObject({ n: 4, today: 2, rest: false });
  expect(readCups(['x', { k: 9, t: 1, p: 'a' }, null], ev, T).n).toBe(0);
  expect(nextGift(7)[0]).toBe(9);
});
test('가장 먼저 17칸을 채운 한 사람만 상품권을 받는다', () => {
  const ev = { at: T, gave: {} };
  const full = (from, step) => Array.from({ length: 9 }, (_, i) => ({ k: 2, t: from + i * step, p: `c${i}` }));
  const members = [{ id: 'a', cups: full(T + 5, DAY) }, { id: 'b', cups: full(T + 1, DAY) }, { id: 'c', cups: full(T, DAY).slice(0, 2) }];
  const rank = cupRank(members, 'c', null, ev, T + 20 * DAY);
  expect(rank.map((r) => [r.m.id, r.n])).toEqual([['b', GOAL], ['a', GOAL], ['c', 4]]);
  expect(cupWinner(rank).m.id).toBe('b');
  expect(giftsDue(rank, ev).filter((g) => g.at === GOAL).map((g) => g.m.id)).toEqual(['b']);
  expect(giftsDue(rank, ev)).toHaveLength(10);
  const on = giveGift({ at: T, gave: {} }, 'c', 3);
  expect(giftsDue(rank, on).filter((g) => g.gave)).toHaveLength(1);
});
test('방장이 켠 그룹에서만 하고, 껐다 켜도 모은 칸이 남는다', () => {
  const on = turnCups(undefined, true, T);
  expect(cupEvent([{ id: 'o', cupOn: on }], 'o')).toEqual({ at: T, gave: {} });
  expect(cupEvent([{ id: 'x', cupOn: on }, { id: 'o' }], 'o')).toBe(null);
  const off = turnCups(on, false, T + 5);
  expect(cupEvent([{ id: 'o', cupOn: off }], 'o')).toBe(null);
  expect(turnCups(off, true, T + 9).at).toBe(T);
});
