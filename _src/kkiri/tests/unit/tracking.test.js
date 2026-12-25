import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { capacitorProvider, locationService, webProvider } from '../../src/services/locationService.js';
import { createTracker } from '../../src/services/tracker.js';

const home = { id: 'h', lat: 33.4996, lng: 126.5312, radius: 100, name: '집', notify: true };
const at = (m, speed = 1) => ({ lat: home.lat + m / 111195, lng: home.lng, accuracy: 8, speed, time: Date.now() });

function fakeStore() {
  const log = { loc: [], track: [], events: [], cells: [] };
  return {
    log,
    writeLocation: async (g, u, d) => log.loc.push([g, d]),
    appendTrack: async (g) => log.track.push(g),
    addVisited: async (g, u, c) => log.cells.push([g, ...c]),
    addEvent: async (g, e) => log.events.push([g, e.type, e.placeName]),
    subscribePlaces: (g, cb) => { cb(g === 'A' ? [home] : []); return () => {}; },
  };
}
let emit;
let stopped;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  stopped = 0;
  locationService.setProvider({ background: false, watch: async (on) => { emit = on; return () => { stopped++; }; } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const flush = () => vi.advanceTimersByTimeAsync(0);

it('공유를 켠 그룹에만 저장하고, 도착 기록은 장소가 있는 그룹에만 남긴다', async () => {
  const store = fakeStore();
  const t = createTracker({ store, uid: 'me', onSelf() {}, onError() {} });
  t.setGroups([{ id: 'A', sharing: true, nickname: '나' }, { id: 'B', sharing: true, nickname: '나' }, { id: 'C', sharing: false }]);
  await flush();
  for (const m of [400, 200, 40]) { emit(at(m)); await vi.advanceTimersByTimeAsync(11_000); }
  expect(new Set(store.log.loc.map(([g]) => g))).toEqual(new Set(['A', 'B']));
  expect(store.log.events).toEqual([['A', 'arrive', '집']]);
  t.setGroups([{ id: 'A', sharing: false }, { id: 'B', sharing: false }]);
  expect(stopped).toBe(1);
  const n = store.log.loc.length;
  await vi.advanceTimersByTimeAsync(600_000);
  expect(store.log.loc).toHaveLength(n);
  t.destroy();
});

it('멈춰 있으면 1시간에 20번 안팎만 저장한다', async () => {
  const store = fakeStore();
  const t = createTracker({ store, uid: 'me', onSelf() {}, onError() {} });
  t.setGroups([{ id: 'A', sharing: true }]);
  await flush();
  for (let i = 0; i < 720; i++) { emit(at(i % 2, 0)); await vi.advanceTimersByTimeAsync(5000); }
  expect(store.log.loc.length).toBeLessThanOrEqual(21);
  expect(store.log.loc.length).toBeGreaterThanOrEqual(18);
  expect(store.log.track).toHaveLength(1);
  t.destroy();
});

it('GPS 가 끊기면 1분 뒤 정지로 바뀐다', async () => {
  const store = fakeStore();
  const t = createTracker({ store, uid: 'me', onSelf() {}, onError() {} });
  t.setGroups([{ id: 'A', sharing: true }]);
  await flush();
  emit(at(0, 15));
  await vi.advanceTimersByTimeAsync(80_000);
  expect(store.log.loc[0][1].status).toBe('vehicle');
  expect(store.log.loc.at(-1)[1]).toMatchObject({ status: 'still', speedKmh: 0 });
  t.destroy();
});

it('시작을 기다리는 사이 멈추면 감시가 남지 않는다', async () => {
  let ready;
  let off = 0;
  locationService.setProvider({ watch: () => new Promise((r) => { ready = r; }) });
  locationService.start(() => {});
  locationService.stop();
  ready(() => { off++; });
  await flush();
  expect(off).toBe(1);
});

it('웹 provider 는 watchPosition 값을 공통 모양으로 바꾼다', async () => {
  const clearWatch = vi.fn();
  vi.stubGlobal('navigator', { geolocation: { clearWatch, watchPosition: (ok, bad) => {
    ok({ coords: { latitude: 1, longitude: 2, accuracy: 5, speed: 3, heading: null }, timestamp: 9 });
    bad({ code: 1, message: 'x' });
    return 7;
  } } });
  const fix = vi.fn();
  const err = vi.fn();
  (await webProvider.watch(fix, err))();
  expect(fix).toHaveBeenCalledWith({ lat: 1, lng: 2, accuracy: 5, speed: 3, heading: null, time: 9 });
  expect(err.mock.calls[0][0].code).toBe('denied');
  expect(clearWatch).toHaveBeenCalledWith(7);
  expect(capacitorProvider.background).toBe(true);
});

it('머문 장소와 시작 시각을 함께 저장하고, 나가면 비운다', async () => {
  const store = fakeStore();
  const t = createTracker({ store, uid: 'me', onSelf() {}, onError() {} });
  t.setGroups([{ id: 'A', sharing: true, nickname: '나' }]);
  await flush();
  emit(at(400));
  await vi.advanceTimersByTimeAsync(11_000);
  const arrived = Date.now();
  emit(at(20));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(store.log.loc.at(-1)[1].place).toEqual({ id: 'h', since: arrived });
  emit(at(300)); emit(at(320));
  await flush();
  expect(store.log.loc.at(-1)[1].place).toBeNull();
  t.destroy();
});

it('다녀온 칸은 처음 한 번만 저장하고, 이력을 지우면 다시 칠한다', async () => {
  const store = fakeStore();
  const t = createTracker({ store, uid: 'me', onSelf() {}, onError() {} });
  t.setGroups([{ id: 'A', sharing: true }]);
  await flush();
  const walk = async () => { for (const m of [0, 600, 1200, 600, 0]) { emit(at(m, 10)); await vi.advanceTimersByTimeAsync(11_000); } };
  await walk();
  const cells = store.log.cells.flatMap(([, ...c]) => c);
  expect(cells.length).toBeGreaterThan(2);
  expect(new Set(cells).size).toBe(cells.length);
  t.forgetVisited('A');
  await walk();
  expect(store.log.cells.flatMap(([, ...c]) => c).length).toBeGreaterThan(cells.length);
  t.destroy();
});

it('SOS 용 현재 위치: 공유가 꺼져 있어도 한 번 구하고 감시를 끈다', async () => {
  let off = 0;
  locationService.setProvider({ watch: async (on) => { setTimeout(() => on({ lat: 1, lng: 2, time: Date.now() }), 500); return () => { off++; }; } });
  vi.setSystemTime(Date.now() + 3600_000);
  const p = locationService.getCurrent();
  await vi.advanceTimersByTimeAsync(600);
  expect((await p).lng).toBe(2);
  expect(off).toBe(1);
});
