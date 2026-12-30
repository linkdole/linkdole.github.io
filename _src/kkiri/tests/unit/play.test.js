import { expect, test } from 'vitest';
import { badgeState, newStamps, walkState } from '../../src/services/badges.js';
import { FEATS, heirs, judge, metersOf } from '../../src/services/feats.js';
import { catchOne, MONSTERS, readMon } from '../../src/services/monsters.js';
import { addHit, answerOf, makeAnswer, makeWish, markWon, questionOf, raidState, readRaid, SHARE, todo, weekEnd, weekOf, wishOf, wishTime } from '../../src/services/play.js';
import { playMark, playNews } from '../../src/services/news.js';
import { addUp, dayWalk } from '../../src/services/walk.js';

const at = (...a) => new Date(...a).getTime();
const T = at(2026, 11, 30, 21);
test('새해 소원은 12월 25일부터 적고 1월 1일 0시에 열린다', () => {
  expect(wishTime(at(2026, 11, 24, 23, 59))).toBe(null);
  expect(wishTime(at(2026, 11, 31, 23, 59, 59))).toMatchObject({ year: 2027, open: false, at: at(2027, 0, 1) });
  expect(wishTime(at(2027, 0, 1))).toMatchObject({ year: 2027, open: true });
  expect(wishTime(at(2027, 1, 1))).toBe(null);
  const m = { wish: makeWish('  건강   하기 ', 2027) };
  expect([wishOf(m, 2027), wishOf(m, 2028), wishOf({ wish: { y: 2027, t: 5 } }, 2027)]).toEqual(['건강 하기', '', '']);
});
test('오늘의 질문: 날마다 바뀌고 어제 답이 남는다', () => {
  expect(questionOf(T)).toBe(questionOf(at(2026, 11, 30, 1)));
  expect(new Set(Array.from({ length: 60 }, (_, i) => questionOf(T + i * 86400_000))).size).toBe(60);
  const a = makeAnswer(null, '김밥', T);
  const b = makeAnswer(makeAnswer(a, '라면', T + 86400_000), '국수', T + 86400_000);
  expect([answerOf({ ask: b }, '20261231'), answerOf({ ask: b }, '20261230'), answerOf({ ask: b }, '20261229')]).toEqual(['국수', '김밥', '']);
  expect(makeAnswer(a, '밥', T + 3 * 86400_000).p).toBe(undefined);
});
test('온 가족 대장: 혼자서는 못 잡고, 둘이면 잡힌다. 월요일마다 새로 온다', () => {
  expect(weekOf(T)).toBe('20261228');
  expect(weekOf(at(2027, 0, 3, 23))).toBe('20261228');
  expect(weekOf(at(2027, 0, 4))).toBe('20270104');
  expect(weekEnd(T)).toBe(at(2027, 0, 4));
  const big = addHit(null, 5000, T, true);
  for (const n of [2, 3, 6, 9]) {
    const l = Array.from({ length: n }, (_, i) => ({ id: `${i}`, raid: i ? null : big }));
    expect(raidState(l, T).done).toBe(false);
    l[1].raid = big;
    expect(raidState(l, T)).toMatchObject({ done: true, fresh: true, left: 0 });
  }
  expect(SHARE * 2).toBeGreaterThan(1);
  const won = markWon(big, T);
  const next = at(2027, 0, 5);
  expect(raidState([{ id: 'a', raid: won }], T)).toMatchObject({ done: true, fresh: false, won: ['20261228'] });
  expect(raidState([{ id: 'a', raid: won }], next)).toMatchObject({ done: false, won: ['20261228'] });
  expect(readRaid(addHit(won, 10, next), next)).toMatchObject({ d: 10, n: 0, won: ['20261228'] });
  expect(readRaid(addHit(big, 1, T + 86400_000, true), T + 86400_000)).toMatchObject({ d: 5001, n: 1 });
  expect(readRaid({ w: weekOf(T), d: 'x', won: 'y' }, T)).toMatchObject({ d: 0, won: [] });
  expect(new Set([0, 7, 14].map((d) => raidState([], T + d * 86400_000).boss.id)).size).toBe(3);
});
test('할 것 세기', () => {
  expect(todo([{ id: 'a' }, { id: 'b' }], 'a', T).count).toBe(3);
  expect(todo([{ id: 'a' }], 'a', at(2027, 2, 1)).count).toBe(1);
});
test('배지: 열 마리마다 하나, 그 안에 희귀가 셋이면 별', () => {
  const [r, c] = [MONSTERS.find((m) => m.rare), MONSTERS.find((m) => !m.rare)];
  let x = null;
  for (let i = 0; i < 23; i++) x = catchOne(x, { key: `1.${i}`, id: i < 3 || i === 12 ? r.id : c.id }, T);
  const s = badgeState(readMon(x, T));
  expect([s.done, s.now, s.rares, [...s.stars]]).toEqual([2, 3, 0, [1]]);
  expect(badgeState(readMon({ all: { [c.id]: 47 } }, T))).toMatchObject({ done: 4, now: 7 }); // 전에 잡은 것도 센다
});
test('걸음 배지: 500걸음부터 여덟 단계, 달마다 새로', () => {
  expect(walkState(430)).toMatchObject({ done: 0, left: 70, next: { goal: 500 }, rate: 0.86 });
  expect(walkState(12_000)).toMatchObject({ done: 5, next: { goal: 15_000 } });
  expect(walkState(50_000)).toMatchObject({ done: 8, next: undefined, left: 0 });
  const f = (id) => FEATS.find((x) => x.name === id);
  const a = newStamps(null, { m: '20261201', month: 1200, got: [] });
  expect(a.fresh.map((x) => x.goal)).toEqual([500, 1000]);
  expect(newStamps(a.seen, { m: '20261201', month: 1300, got: [] }).fresh).toEqual([]);
  expect(newStamps(a.seen, { m: '20270101', month: 600, got: [f('아침새')] }).fresh.map((x) => x.name)).toEqual(['새싹 배지', '아침새']);
});
const D = (o, fly = 0) => { const d = Array(25).fill(0); for (const [h, n] of Object.entries(o)) d[h] = Math.round(n * 0.7); d[24] = fly; return d; };
const names = (days, x = {}) => judge({ days, total: 0, good: 0, ...x }).got.map((g) => g.name);
test('걸음왕 배지 72종: 순서 없이 조건만 채우면 받는다', () => {
  expect(FEATS.length).toBe(72);
  expect(new Set(FEATS.map((x) => x.name)).size).toBe(72);
  expect(names({})).toEqual([]);
  expect(names({}, { total: 100_000 }).sort()).toEqual(['공원투어', '숨은골목길', '스트레칭왕', '슬로우라이프', '칼로리왕'].sort());
  expect(names({ 20261230: D({ 6: 1100 }) }).sort()).toEqual(['아침새', '천사걸음'].sort()); // 수요일
  expect(names({ 20261230: D({ 7: 500, 8: 500 }) })).toEqual(['출근길런']);
  expect(names({ 20261227: D({ 8: 1000 }) })).toEqual([]); // 일요일
  expect(names({ 20261230: D({ 22: 600 }) })).toEqual(['밤도깨비']);
  expect(names({ 20261230: D({ 9: 500, 20: 500 }) })).toEqual(['펫산책러']);
  expect(names({ 20261225: D({ 19: 2000 }) })).toEqual(expect.arrayContaining(['불금러', '대식가탈출', '동네한바퀴']));
  expect(names({ 20261226: D({ 11: 2500, 15: 2500 }), 20261227: D({ 11: 2500, 15: 2500 }) })).toEqual(expect.arrayContaining(['주말러너', '카페투어']));
  expect(names({ 20261230: D({}, 1) })).toEqual(['비행기모드']);
  expect(names({}, { pals: 1, won: 1, good: 30 })).toEqual(['단짝걷기', '바른자세', '가족산책', '수분천재']);
  const week = (n, s) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`202612${10 + i}`, D({ 11: s })]));
  expect(names(week(7, 1500 * 2))).toEqual(expect.arrayContaining(['꾸준함의신', '작심삼일타파']));
  expect(names({ ...week(3, 2100), 20261214: D({ 11: 2100 }) })).not.toContain('작심삼일타파');
  expect(names(week(15, 2100))).toContain('눈길도파커');
  const jan = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`202701${String(i + 1).padStart(2, '0')}`, D({ 11: 1000 })]));
  expect(names(jan)).toEqual(expect.arrayContaining(['월간퍼펙트', '눈도장광광']));
  expect(judge({ days: {}, total: 90_000, good: 0 }, ['a5']).got.map((g) => g.name)).toContain('아침새'); // 한 번 받은 것은 남는다
  expect(judge({ days: {}, total: 90_000, good: 0 }).left[0].f.name).toBe('칼로리왕'); // 가장 가까운 것부터
});
test('600만을 넘어도 배지는 이어진다', () => {
  expect(heirs(5_900_000)).toEqual([]);
  expect(judge({ days: {}, total: 8_100_000, good: 0 }).got.map((g) => g.name)).toEqual(expect.arrayContaining(['황제보행', '황제보행 2세', '황제보행 3세']));
  expect(heirs(8_100_000).at(-1)).toMatchObject({ name: '황제보행 4세', goal: 9_000_000 });
});
test('지금까지의 걸음은 옛 경로가 지워져도 이어진다', () => {
  const m = (n) => { const d = Array(25).fill(0); d[12] = n; return d; };
  const days = { 20261227: m(70), 20261228: m(700), 20261229: m(350), 20261230: m(70) };
  const a = addUp(null, days, '20261230', '20261229');
  expect(a).toEqual({ total: 1700, good: 1, settled: true, t: 770, d: '20261228', c: 1 });
  expect(addUp(a, days, '20261230', '20261229')).toMatchObject({ total: 1700, settled: false, t: 770, d: '20261228' });
  expect(addUp(a, { 20261229: m(350), 20261230: m(70), 20261231: m(7) }, '20261231', '20261230')).toMatchObject({ total: 1710, t: 1120, d: '20261229', c: 1 });
});
test('걸은 것만 센다', () => {
  const go = (n, step, v, t0 = 0) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 60_000, lat: 33.25 + i * step, lng: 126.5, v }));
  expect(metersOf(dayWalk(go(21, 0.0006, 4)))).toBeGreaterThan(1200);
  expect(metersOf(dayWalk(go(21, 0.0006, 4)))).toBeLessThan(1400);
  expect(metersOf(dayWalk(go(21, 0.006, 40)))).toBe(0);
  expect(metersOf(dayWalk(go(200, 0.0000001, 0)))).toBe(0);
});
test('다 같이 소식: 다른 가족이 새로 한 것만', () => {
  const mom = (x) => ({ id: 'm', nickname: '엄마', ...x });
  const old = { m: playMark(mom({}), T), s: playMark({ id: 's' }, T) };
  expect(playNews({}, [mom({ wish: makeWish('a', 2027) })], 'me', T)).toEqual([]);
  expect(playNews(old, [mom({}), { id: 'me', nickname: '나', wish: makeWish('a', 2027) }], 'me', T)).toEqual([]);
  expect(playNews(old, [mom({ wish: makeWish('a', 2027), raid: addHit(null, 52, T, true) }), { id: 's', nickname: '아들', ask: makeAnswer(null, '밥', T) }], 'me', T)).toEqual(['엄마가 대장을 52만큼 공격했어요', '엄마가 새해 소원을 적었어요', '아들이 오늘의 질문에 답했어요']);
  expect(playNews(old, [mom({ raid: addHit(null, 10, T) })], 'me', T)).toEqual([]); // 몬스터를 잡아 보탠 것은 조용히
});
