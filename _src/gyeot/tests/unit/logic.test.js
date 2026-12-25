import { describe, expect, it } from 'vitest';
import { evaluateGeofences } from '../../src/services/geofence.js';
import { distanceM, splitByGap } from '../../src/services/geo.js';
import { cleanCode, makeInviteCode } from '../../src/services/inviteCode.js';
import { createMotion, statusFromSpeed } from '../../src/services/motion.js';

const home = { id: 'h', lat: 33.4996, lng: 126.5312, radius: 100, name: '집' };
const north = (m, accuracy = 10) => ({ lat: home.lat + m / 111195, lng: home.lng, accuracy });

describe('이동 상태', () => {
  it('15km/h 이상이면 차량', () => {
    expect([0, 1.4, 1.5, 14.9, 15, 60].map(statusFromSpeed)).toEqual(['still', 'still', 'walk', 'walk', 'vehicle', 'vehicle']);
  });
  it('기기가 준 속도(m/s)를 km/h 로 바꾼다', () => {
    const m = createMotion();
    for (let i = 0; i < 3; i++) m.update({ ...north(i * 10), speed: 10, time: i * 1000 });
    expect(m.update({ ...north(40), speed: 10, time: 4000 })).toEqual({ speedKmh: 36, status: 'vehicle' });
  });
  it('속도가 없으면 거리로 계산한다 (10초에 100m = 36km/h)', () => {
    const m = createMotion();
    let r;
    for (let i = 0; i < 5; i++) r = m.update({ ...north(i * 100), speed: null, time: i * 10_000 });
    expect(r.speedKmh).toBeCloseTo(36, 0);
  });
  it('제자리 GPS 흔들림은 정지, 한 번 튄 값은 무시', () => {
    const m = createMotion();
    let r;
    [0, 6, 2, 8].forEach((d, i) => { r = m.update({ ...north(d, 20), speed: null, time: i * 5000 }); });
    expect(r.status).toBe('still');
    expect(m.update({ ...north(9), speed: 20, time: 25_000 }).status).toBe('still');
  });
});

describe('도착·출발', () => {
  const run = (fixes, places = [home]) => {
    let state = {};
    const log = [];
    for (const f of fixes) {
      const r = evaluateGeofences(state, places, f);
      state = r.state;
      log.push(...r.events.map((e) => e.type));
    }
    return { log, state };
  };
  it('들어오면 도착 1번, 나가면 출발 1번', () => {
    expect(run([north(300), north(90), north(20), north(200), north(260), north(400)]).log).toEqual(['arrive', 'leave']);
  });
  it('경계에서 흔들려도 반복 기록하지 않는다', () => {
    expect(run([north(300), north(95), north(108), north(97), north(112), north(99), north(105)]).log).toEqual(['arrive']);
  });
  it('밖으로 한 번 튄 값으로는 출발하지 않는다', () => {
    expect(run([north(300), north(20), north(500), north(20)]).log).toEqual(['arrive']);
  });
  it('이미 안에 있을 때 등록한 장소는 도착으로 치지 않는다', () => {
    expect(run([north(10), north(12)]).log).toEqual([]);
  });
  it('아주 부정확한 위치는 판정하지 않는다', () => {
    expect(run([north(300), north(0, 900)]).log).toEqual([]);
  });
  it('반경을 바꾸면 처음부터 다시 판정한다', () => {
    const { state } = run([north(150)]);
    expect(evaluateGeofences(state, [{ ...home, radius: 200 }], north(150)).events).toEqual([]);
  });
  it('장소 1000곳도 판정한다', () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({ ...home, id: `p${i}` }));
    expect(run([north(300), north(10)], many).log).toHaveLength(1000);
  });
});

it('초대 코드는 헷갈리는 글자가 없는 6자리', () => {
  for (let i = 0; i < 500; i++) expect(makeInviteCode()).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  expect(cleanCode(' ab-c2 3d9 ')).toBe('ABC23D');
});
it('거리와 끊긴 경로', () => {
  expect(distanceM(home, north(100))).toBeCloseTo(100, 0);
  expect(splitByGap([{ t: 0 }, { t: 1000 }, { t: 3600_000 }])).toHaveLength(2);
});
