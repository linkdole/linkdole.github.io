import { describe, expect, it } from 'vitest';
import { currentStay, evaluateGeofences } from '../../src/services/geofence.js';
import { eventText, shouldToast } from '../../src/services/eventText.js';
import { alertOf, toggleWho } from '../../src/services/alerts.js';
import { cellOf, cellRing, cellsBetween, outline } from '../../src/services/hexGrid.js';
import { stayLabel } from '../../src/services/time.js';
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

it('체류 시간 문구', () => {
  const m = 60_000;
  expect([0, 45 * m, 60 * m, 135 * m, 27 * 60 * m, 48 * 60 * m].map(stayLabel)).toEqual(['방금', '45분째', '1시간째', '2시간 15분째', '1일 3시간째', '2일째']);
});
it('겹친 장소는 더 작은 곳에 머문 것으로 본다', () => {
  const big = { ...home, id: 'b', radius: 500 };
  const { state } = evaluateGeofences({}, [big, home], north(5), 1000);
  expect(currentStay(state, [big, home])).toEqual({ id: 'h', since: 1000 });
});
it('알림 문구와 토스트 대상', () => {
  const leave = { type: 'leave', uid: 'a', nickname: '민지', placeName: '학원', notify: true };
  expect(eventText(leave)).toBe('민지 · 학원에서 출발');
  expect(shouldToast(leave, 'me')).toBe(true);
  expect(shouldToast({ ...leave, notify: false }, 'me')).toBe(false);
  const msg = { type: 'msg', uid: 'a', nickname: '민지', to: 'me', toName: '아빠', text: '전화 줘' };
  expect(eventText(msg)).toBe('민지 → 아빠: 전화 줘');
  expect([shouldToast(msg, 'me'), shouldToast(msg, 'x'), shouldToast(msg, 'a')]).toEqual([true, false, false]);
});
it('육각형 칸: 자기 칸 안에 있고, 이동 구간이 빈틈없이 이어진다', () => {
  for (let i = 0; i < 300; i++) {
    const p = { lat: 33.2 + Math.random() * 4.5, lng: 126.2 + Math.random() * 3 };
    const ring = cellRing(cellOf(p));
    const c = { lat: ring.reduce((n, r) => n + r[0], 0) / 6, lng: ring.reduce((n, r) => n + r[1], 0) / 6 };
    expect(distanceM(p, c)).toBeLessThan(140);
    expect(cellOf(c)).toBe(cellOf(p));
  }
  const path = cellsBetween(north(0), north(2000));
  expect(path.length).toBeGreaterThanOrEqual(5);
  expect(cellsBetween(north(0), north(50_000))).toHaveLength(1);
});

it('칸 테두리: 한 칸은 6변, 붙은 두 칸은 10변, 안쪽 선은 없다', () => {
  expect(outline(['0,0'])).toHaveLength(6);
  for (const n of ['101,200', '100,201', '99,201', '99,200', '100,199', '101,199']) {
    const edges = outline(['100,200', n]);
    expect(edges).toHaveLength(10);
    // 이어진 고리면 모든 꼭짓점이 정확히 두 번씩 나온다
    const count = {};
    edges.flat().forEach(([a, b]) => { const k = `${a.toFixed(6)},${b.toFixed(6)}`; count[k] = (count[k] || 0) + 1; });
    expect(Object.values(count).every((c) => c === 2)).toBe(true);
  }
});

describe('도착 전 알림과 내가 고른 알림', () => {
  const types = (fixes) => {
    let state = {};
    return fixes.flatMap((f) => { const r = evaluateGeofences(state, [home], f); state = r.state; return r.events.map((e) => e.type); });
  };
  it('멀리서 1km 안으로 들어올 때 한 번만 알린다', () => {
    expect(types([north(3000), north(1050), north(1150), north(1050), north(600), north(20)])).toEqual(['near', 'arrive']);
  });
  it('집에서 막 나온 것이나 근처를 맴도는 것은 도착 전이 아니다', () => {
    expect(types([north(10), north(300), north(400), north(900), north(500)])).toEqual(['leave']);
  });
  it('예전 버전이 저장해 둔 상태에서는 잘못 울리지 않는다', () => {
    const { state } = evaluateGeofences({}, [home], north(500));
    delete state[home.id].near;
    expect(evaluateGeofences(state, [home], north(480)).events).toEqual([]);
  });
  const ev = (type, uid = 'a') => ({ type, uid, placeId: 'p', notify: true });
  it('고르지 않으면 도착·출발만', () => {
    expect(['near', 'arrive', 'leave'].map((t) => shouldToast(ev(t), 'me'))).toEqual([false, true, true]);
  });
  it('사람마다 고른 것만, 장소를 끄면 모두 조용히', () => {
    const alerts = { p: { on: true, who: { a: 'n', b: '' } } };
    expect(['near', 'arrive', 'leave'].map((t) => shouldToast(ev(t), 'me', alerts))).toEqual([true, false, false]);
    expect(shouldToast(ev('arrive', 'b'), 'me', alerts)).toBe(false);
    expect(shouldToast(ev('arrive', 'c'), 'me', alerts)).toBe(true);
    expect(shouldToast(ev('arrive', 'c'), 'me', { p: { on: false, who: {} } })).toBe(false);
  });
  it('켜고 끄기', () => {
    let a = alertOf(undefined, { id: 'p', notify: true });
    a = toggleWho(a, 'x', 'n'); expect(a.who.x).toBe('nio');
    a = toggleWho(a, 'x', 'i'); expect(a.who.x).toBe('no');
    a = toggleWho(toggleWho(a, 'x', 'n'), 'x', 'o'); expect(a.who.x).toBe('');
  });
});
