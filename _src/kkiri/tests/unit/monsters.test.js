import { expect, test } from 'vitest';
import { besideMe, bossesAround, catchOne, hiddenWhy, isLost, miss, MONSTERS, monstersAround, monthCount, monthOf, NEW_YEAR, readMon, tooFast } from '../../src/services/monsters.js';

const T = new Date(2026, 11, 30, 14).getTime();
test('세계 어디서나 나오고, 같은 때 같은 곳이면 가족에게 똑같다', () => {
  for (const [lat, lng] of [[33.25, 126.5], [47.92, 106.92], [35.68, 139.76], [-33.87, 151.2], [40.7, -74], [64.1, -21.9], [0, 0], [-0.0001, 179.9999]]) {
    const a = monstersAround({ lat, lng }, T);
    expect(a.length, `${lat},${lng}`).toBeGreaterThan(1);
    expect(a.length).toBeLessThan(24);
    const b = monstersAround({ lat: lat + 0.0004, lng }, T + 60_000);
    for (const x of a.filter((m) => m.m < 250)) expect(b.find((y) => y.key === x.key)).toMatchObject({ id: x.id, lat: x.lat, lng: x.lng });
  }
  const keys = (t) => monstersAround({ lat: 33.25, lng: 126.5 }, t).map((m) => m.id).join();
  expect(keys(T)).not.toBe(keys(T + 3 * 3600_000));
});
test('여러 종류가 고루 나오고 이름이 겹치지 않는다', () => {
  expect(new Set(MONSTERS.map((m) => m.name)).size).toBe(MONSTERS.length);
  const seen = [];
  for (let d = 0; d < 400; d++) seen.push(...monstersAround({ lat: 48.85, lng: 2.35 }, T + d * 3 * 3600_000));
  expect(new Set(seen.map((m) => m.id)).size).toBeGreaterThan(600);
  const rare = seen.filter((m) => m.rare).length / seen.length;
  expect(rare).toBeGreaterThan(0.05);
  expect(rare).toBeLessThan(0.11);
});
test('10km/h 이상이면 구경만 하고, 멈춘 뒤 1분이 지나야 잡힌다. 밤에는 쉰다', () => {
  const at = (speedKmh, now) => ({ speedKmh, status: speedKmh >= 15 ? 'vehicle' : 'walk', updatedAt: now });
  expect(tooFast(at(9, T), T)).toBe(false);
  expect(tooFast(at(10, T), T)).toBe(true);
  expect(hiddenWhy(at(40, T), T)).toBe(null);
  expect(tooFast(at(0, T + 30_000), T + 30_000)).toBe(true);
  expect(tooFast(at(0, T + 61_000), T + 61_000)).toBe(false);
  const night = new Date(2026, 11, 30, 23).getTime();
  expect(hiddenWhy(at(3, night), night)).toMatch('밤');
  expect(hiddenWhy(null, T)).toBeTruthy();
});
test('같은 자리는 한 번만 잡고, 달이 바뀌면 순위만 새로 센다', () => {
  const [x, y] = monstersAround({ lat: 33.25, lng: 126.5 }, T);
  const a = catchOne(null, x, T);
  expect(catchOne(a, x, T)).toBe(null);
  const b = catchOne(a, y, T);
  expect(readMon(b, T)).toMatchObject({ n: 2, total: 2, m: monthOf(T) });
  expect(readMon(b, T + 5 * 86400_000)).toMatchObject({ n: 0, total: 2 });
  expect(readMon({ all: { 0: 5, 99999: 1, 5: 'x', 6: 3 }, n: 'z', got: 7 }, T)).toMatchObject({ total: 3, n: 0, got: [] });
});
test('이번 달에 잡은 희귀 마릿수를 센다', () => {
  const [a, b] = MONSTERS.filter((m) => m.rare);
  const c = MONSTERS.find((m) => !m.rare);
  const m = monthOf(T);
  expect(readMon({ m, n: 6, all: { [a.id]: 3, [b.id]: 1, [c.id]: 2 } }, T).rares).toBe(4); // 따로 적기 전의 자료
  let x = catchOne({ m, n: 1, r: 0, all: { [c.id]: 1 } }, { key: '1.1.1', id: a.id }, T);
  x = catchOne(x, { key: '1.1.2', id: c.id }, T);
  expect(readMon(x, T)).toMatchObject({ n: 3, rares: 1 });
  expect(readMon(x, T + 5 * 86400_000)).toMatchObject({ n: 0, rares: 0 });
  expect(readMon(catchOne(x, { key: '9.1.1', id: c.id }, T + 5 * 86400_000), T + 5 * 86400_000)).toMatchObject({ n: 1, rares: 0 });
});
test('희귀를 세 번 놓치면 사라지고, 때가 바뀌면 잊는다', () => {
  expect([miss('5.1.1'), miss('5.1.1'), isLost('5.1.1'), miss('5.1.1'), isLost('5.1.1'), isLost('5.1.2')]).toEqual([2, 1, false, 0, true, false]);
  miss('6.1.1');
  expect(isLost('5.1.1')).toBe(false);
});

test('새해 몬스터는 1월 1일에만 나온다', () => {
  const near = (t) => [0, 1, 2, 3].flatMap((i) => monstersAround({ lat: 33.25 + i * 0.01, lng: 126.5 }, t));
  const day = near(new Date(2027, 0, 1, 11).getTime());
  expect(day.some((m) => m.event)).toBe(true);
  expect(day.some((m) => !m.event)).toBe(true);
  for (const t of [new Date(2026, 11, 31, 20), new Date(2027, 0, 2, 9)]) expect(near(t.getTime()).some((m) => m.event)).toBe(false);
  const x = catchOne(null, { key: '1.1.1', id: NEW_YEAR[0].id }, T);
  expect(readMon(x, T)).toMatchObject({ n: 1, kinds: 0, rares: 0 });
});
test('대장은 드물게 나오고, 곁에 있는 가족을 안다', () => {
  let n = 0;
  for (let i = 0; i < 200; i++) { const b = bossesAround({ lat: 33.25, lng: 126.5 }, T + i * 3 * 3600_000); n += b.length; expect(b.every((m) => m.m <= 700)).toBe(true); }
  const names = (t) => new Set(Array.from({ length: 90 }, (_, i) => bossesAround({ lat: 33 + i * 0.05, lng: 126.5 }, t)).flat().map((b) => b.name));
  expect([...names(T)].sort()).toEqual(['금대장', '꽃대장', '뿔대장']);
  expect([...names(new Date(2027, 0, 1, 11).getTime())].sort()).toEqual(['여명의 군주', '축제의 파수꾼']);
  expect(n / 200).toBeGreaterThan(0.6);
  expect(n / 200).toBeLessThan(1.8);
  const at = (d, ago = 0) => ({ lat: 33.25 + d / 111195, lng: 126.5, updatedAt: T - ago });
  expect(besideMe({ me: at(0), a: at(50), b: at(300), c: at(20, 11 * 60_000) }, 'me', T)).toEqual(['a']);
});
test('달이 바뀌면 지난달 성적을 남긴다', () => {
  const [x, y] = monstersAround({ lat: 33.25, lng: 126.5 }, T);
  const dec = catchOne(null, x, T);
  const jan = catchOne(dec, { ...y, key: '9.9.9' }, T + 5 * 86400_000);
  expect(monthCount(jan, '202612').n).toBe(1);
  expect(monthCount(jan, '202701').n).toBe(1);
  expect(monthCount(catchOne(jan, { ...y, key: '9.9.8' }, T + 6 * 86400_000), '202612').n).toBe(1);
  expect(monthCount(dec, '202611').n).toBe(0);
});
test('양을 잡아라: 1월에만, 집에서도 하루 몇 마리, 황금은 세 마리', async () => {
  const { yangAround, yangScore, yangRank, catchOne, readMon, reachOf, YANG } = await import('../../src/services/monsters.js');
  let [day, gold, all] = [0, 0, 0];
  for (let i = 0; i < 60; i++) for (const h of [6, 9, 12, 15, 18, 21]) {
    const now = new Date(2027, 0, 5, h, 10).getTime();
    const list = yangAround({ lat: 33.25 + i * 0.01, lng: 126.5 }, now);
    day += list.filter((m) => m.m <= reachOf(m, now)).length; all += list.length; gold += list.filter((m) => m.rare).length;
    expect(list).toEqual(yangAround({ lat: 33.25 + i * 0.01, lng: 126.5 }, now + 60_000));
  }
  expect(day / 60).toBeGreaterThan(4); expect(day / 60).toBeLessThan(15);
  expect(gold / all).toBeGreaterThan(0.02); expect(gold / all).toBeLessThan(0.12);
  expect(yangAround({ lat: 33.25, lng: 126.5 }, new Date(2027, 1, 1).getTime())).toEqual([]);
  const t = new Date(2027, 0, 5, 12).getTime();
  const a = catchOne(catchOne(null, { key: '1.y1.1', id: 4005 }, t), { key: '1.y1.2', id: 4000 }, t + 9000);
  const { yangRound, yangEnd } = await import('../../src/services/monsters.js');
  const at = (d, h = 12) => new Date(2027, 0, d, h).getTime();
  expect([1, 3, 4, 10, 11, 31, 32].map((d) => yangRound(at(d)))).toEqual([0, 0, 1, 1, 2, 4, 5]);
  expect(yangEnd(at(1))).toBe(at(4, 0));
  expect(yangScore(a, 1)).toEqual({ n: 4, gold: 1, t: t + 9000 });
  expect(yangRank([{ id: 'a', mon: a }, { id: 'b', mon: { yw: { w: 1, n: 4, t } } }, { id: 'c' }], '', null, 1).map((x) => x.m.id)).toEqual(['b', 'a', 'c']);
  // 판을 나누기 전에 잡은 것은 첫 판. 다음 주에 잡으면 0부터, 지난주 것은 남는다. 다른 몬스터를 잡아도 그대로
  const early = { all: { 4000: 2, 4005: 1 }, yt: at(1) };
  expect(yangScore(early, 0).n).toBe(5);
  expect(yangScore(catchOne(early, { key: '1.y2.2', id: 4001 }, at(1, 13)), 0).n).toBe(6);
  const next = catchOne(catchOne(early, { key: '2.y1.1', id: 4001 }, at(5)), { key: '2.1.1', id: 1000 }, at(5));
  expect([yangScore(next, 1).n, yangScore(next, 0).n, yangScore(next, 2).n]).toEqual([1, 5, 0]);
  const skip = catchOne(next, { key: '3.y1.1', id: 4001 }, at(20));
  expect([yangScore(skip, 3).n, yangScore(skip, 2).n, yangScore(skip, 0).n]).toEqual([1, 0, 0]);
  expect(readMon(next, at(5)).total).toBe(5); expect(YANG.length).toBe(6);
});

test('양 이벤트 중에도 지도에 그리는 여덟 마리 안에 보통 몬스터가 가장 많다', async () => {
  const { lineUp } = await import('../../src/services/monsters.js');
  const c = { plain: 0, yang: 0, local: 0 }; let none = 0; let n = 0;
  for (let i = 0; i < 60; i++) for (const h of [9, 12, 15, 18]) {
    const top = lineUp({ lat: 33.2 + i * 0.003, lng: 126.5 }, new Date(2027, 0, 5, h, 10).getTime()).slice(0, 8);
    const plain = top.filter((m) => !m.yang && !m.local && !m.boss).length;
    c.plain += plain; c.yang += top.filter((m) => m.yang).length; c.local += top.filter((m) => m.local).length; n += 1; none += plain ? 0 : 1;
  }
  expect(c.plain).toBeGreaterThan(c.yang); expect(c.plain).toBeGreaterThan(c.local); expect(none / n).toBeLessThan(0.02);
});
