import { describe, expect, it } from 'vitest';
import { cellOf } from '../../src/services/hexGrid.js';
import { cellsAround, driveSummary, exploredPercent, fastParts, flights, frameAt, replayFrames, timeline, together, togetherMinutes, travelMinutes, tripProgress } from '../../src/services/insights.js';
import { packSticker, readSticker } from '../../src/services/sticker.js';

const T = 1_800_000_000_000;
const MIN = 60_000;
const at = (m) => ({ lat: 33.5 + m / 111_195, lng: 126.5 });
const HOME = { id: 'home', name: '집', kind: 'home', ...at(0), radius: 100 };
const WORK = { id: 'work', name: '회사', ...at(8000), radius: 100 };

function commute() {
  const pts = [{ t: T, ...at(0), v: 0, s: 'still' }];
  for (let i = 0; i <= 80; i++) pts.push({ t: T + 60 * MIN + i * 10_000, ...at(i * 100), v: 36, s: 'vehicle' });
  return pts;
}

describe('이동 기록 나누기', () => {
  it('집에 머묾 → 차로 이동 → 회사에 머묾', () => {
    const list = timeline(commute(), [HOME, WORK], T + 180 * MIN);
    expect(list.map((x) => x.type)).toEqual(['stay', 'move', 'stay']);
    expect(list[0].place.id).toBe('home');
    expect(list[0].to - list[0].from).toBeGreaterThanOrEqual(60 * MIN);
    expect(list[1].car).toBe(true);
    expect(list[1].km).toBeGreaterThan(7.5);
    expect(list[1].km).toBeLessThan(8.3);
    expect(list[2]).toMatchObject({ now: true, place: { id: 'work' } });
    expect(driveSummary(list)).toMatchObject({ count: 1, top: 36 });
  });
  it('걷기는 운전으로 세지 않는다', () => {
    const pts = Array.from({ length: 60 }, (_, i) => ({ t: T + i * 15_000, ...at(i * 18), v: 4.3, s: 'walk' }));
    const list = timeline(pts, []);
    expect(list).toHaveLength(1);
    expect(list[0].car).toBe(false);
    expect(driveSummary(list).count).toBe(0);
  });
  it('폰이 꺼졌다가 먼 곳에서 켜지면 그 사이를 머문 것으로 늘리지 않는다', () => {
    const list = timeline([{ t: T, ...at(0), v: 0, s: 'still' }, { t: T + 300 * MIN, ...at(50_000), v: 0, s: 'still' }], [HOME]);
    expect(list).toEqual([]);
  });
  it('빈 경로도 괜찮다', () => expect(timeline([], [], T)).toEqual([]));
  it('빠른 구간만 색을 바꾼다', () => {
    const pts = [30, 30, 70, 72, 110, 20].map((v, i) => ({ t: T + i * 10_000, ...at(i * 200), v }));
    expect(fastParts(pts).map((x) => x.line.length)).toEqual([3, 2]);
  });
});

describe('가는 중', () => {
  const trip = { ...at(0), at: T, startM: 4000, radius: 100 };
  const loc = (m, status, speedKmh) => ({ ...at(m), status, speedKmh, updatedAt: T });
  it('걸으면 걷는 속도로, 멈추면 시간을 말하지 않는다', () => {
    expect(tripProgress(trip, loc(2000, 'walk', 4), T)).toMatchObject({ min: 39, ratio: expect.closeTo(0.5, 3) });
    expect(tripProgress(trip, loc(2000, 'still', 0), T).min).toBeNull();
  });
  it('도착하거나 오래되면 사라진다', () => {
    expect(tripProgress(trip, loc(50, 'walk', 4), T)).toBeNull();
    expect(tripProgress(trip, { ...loc(2000, 'walk', 4), updatedAt: T + 5 * 3600_000 }, T + 5 * 3600_000)).toBeNull();
  });
});

describe('같이 있음', () => {
  const m = (id) => ({ id, sharing: true });
  const l = (d, extra) => ({ ...at(d), accuracy: 10, updatedAt: T, ...extra });
  it('50m 안에 모인 사람끼리 묶는다', () => {
    const g = together([m('a'), m('b'), m('c'), m('d')], { a: l(0), b: l(40), c: l(80), d: l(900) }, T);
    expect(g.map((x) => x.ids)).toEqual([['a', 'b', 'c']]);
  });
  it('연결이 끊겼거나 위치가 부정확하면 빼고 센다', () => {
    expect(together([m('a'), m('b')], { a: l(0), b: l(10, { updatedAt: T - 3600_000 }) }, T)).toEqual([]);
    expect(together([m('a'), m('b')], { a: l(0), b: l(10, { accuracy: 500 }) }, T)).toEqual([]);
  });
});

it('동네 탐험률은 집 둘레 칸 중 다녀온 비율', () => {
  const around = cellsAround(HOME);
  expect(around.size).toBeGreaterThan(580);
  expect(around.size).toBeLessThan(710);
  expect(exploredPercent([cellOf(HOME), cellOf(HOME), '0,0'], around)).toBeCloseTo(100 / around.size, 5);
});

describe('경로 재생·비행기·함께한 시간', () => {
  const T = 1_800_000_000_000;
  const MIN = 60_000;
  const at = (t, lat, lng = 126.5, v = 0) => ({ t: T + t * MIN, lat, lng, v });
  it('제주에서 부산까지 한 시간 만에 나타나면 비행기, 차로 달린 것은 아니다', () => {
    expect(flights([at(0, 33.507, 126.493), at(70, 35.179, 128.938)])).toHaveLength(1);
    expect(flights([at(0, 33.507, 126.493), at(70, 33.25, 126.56)])).toHaveLength(0);
    expect(flights([at(0, 33.507, 126.493), at(600, 35.179, 128.938)])).toHaveLength(0);
  });
  it('재생은 처음 자리에서 시작해 마지막 자리에서 끝나고 시간이 거꾸로 가지 않는다', () => {
    const pts = [at(0, 33.5), at(30, 33.5), ...Array.from({ length: 11 }, (_, i) => at(31 + i, 33.5 + i * 0.002, 126.5, 13)), at(80, 33.52)];
    const film = replayFrames([...timeline(pts, []), ...flights(pts)].sort((a, b) => a.from - b.from));
    expect(film.length).toBeGreaterThan(2);
    expect(frameAt(film, 0).lat).toBeCloseTo(33.5, 4);
    expect(frameAt(film, 999).lat).toBeCloseTo(33.52, 3);
    let last = 0;
    for (let u = 0; u <= film.length; u += 0.1) { const f = frameAt(film, u); expect(f.t).toBeGreaterThanOrEqual(last); last = f.t; }
  });
  it('같이 있던 시간만 센다', () => {
    const a = [at(0, 33.5), at(120, 33.6)];
    const b = [at(0, 33.5003), at(60, 33.55)];
    const n = togetherMinutes(a, b, T + 180 * MIN);
    expect(n).toBeLessThanOrEqual(65);
    expect(togetherMinutes([at(0, 33.5)], [at(0, 33.5005)], T + 60 * MIN)).toBe(65);
    expect(togetherMinutes([], b, T)).toBe(0);
    expect(togetherMinutes([at(0, 33.5)], [at(0, 33.5)], T + 48 * 60 * MIN)).toBe(845);
  });
  it('스티커 묶음', () => {
    expect(readSticker(packSticker('❤️', 12))).toEqual({ emoji: '❤️', count: 12 });
    expect(readSticker('🔥')).toEqual({ emoji: '🔥', count: 1 });
    expect(readSticker('안녕')).toBe(null);
    expect(packSticker('🔥', 500)).toBe('🔥×99');
  });
  it('거리로 어림한 시간', () => { expect(travelMinutes(2200)).toEqual({ walk: 38, bike: 12, car: 8 }); });
});
