import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

// 앱에 실제로 들어가는 묶음 파일을 그대로 시험한다 (npm run build:brain)
const code = readFileSync('native/tracker/android/src/main/assets/kkiri-brain.js', 'utf8');
const HOME = { id: 'home', name: '집', lat: 33.5, lng: 126.5, radius: 100, notify: true };
const T0 = 1_800_000_000_000;
const north = (m) => HOME.lat + m / 111_195;

let call; let state; let log;
const config = { projectId: 'p', uid: 'me', rooms: [{ gid: 'g1', nickname: '아빠', places: [HOME] }] };
function step(t, meters, extra = {}) {
  const fix = meters === null ? null : { lat: north(meters), lng: HOME.lng, accuracy: 10, speed: null, heading: null, time: t, ...extra.fix };
  const out = JSON.parse(call(JSON.stringify({ config, state, fix, battery: 80, charging: false, now: t, foreground: false, ...extra, fix })));
  state = out.state;
  log.push(...out.commits.map((c) => ({ ...c, t })));
  return out;
}
const of = (kind) => log.filter((c) => c.kind === kind);
const types = () => of('event').map((c) => c.writes[0].update.fields.type.stringValue);

beforeEach(() => {
  const box = {};
  vm.runInNewContext(`${code}\nthis.fn = kkiriBrain;`, box);
  call = box.fn; state = null; log = [];
});

describe('앱이 닫혀 있을 때의 위치 판단', () => {
  it('첫 위치를 바로 올리고, 제자리에 3분 있으면 쉰다', () => {
    expect(step(T0, 0).mode).toBe('active');
    expect(of('location')).toHaveLength(1);
    expect(step(T0 + 60_000, null).mode).toBe('active');
    expect(step(T0 + 181_000, null).mode).toBe('rest');
    const last = of('location').at(-1).writes[0].update.fields;
    expect(last.rest).toEqual({ booleanValue: true });
    expect(last.place.mapValue.fields.id.stringValue).toBe('home');
  });

  it('등록 안 한 곳에서는 15분 깨어 있어, 8분 기다리다 차에 타도 바로 따라간다', () => {
    step(T0, 3000);
    for (let m = 1; m <= 8; m++) expect(step(T0 + m * 60_000, 3000).mode).toBe('active');
    let t = T0 + 8 * 60_000; let d = 3000;
    for (let i = 0; i < 15; i++) { t += 2000; d += 22; step(t, d, { fix: { speed: 11 } }); }
    const last = of('location').at(-1);
    expect(last.writes[0].update.fields.status.stringValue).toBe('vehicle');
    expect(t - last.t).toBeLessThanOrEqual(14_000);
  });

  it('등록 안 한 곳도 15분이 지나거나 배터리가 적으면 쉰다', () => {
    step(T0, 3000); expect(step(T0 + 14 * 60_000, null).mode).toBe('active'); expect(step(T0 + 15 * 60_000 + 1000, null).mode).toBe('rest');
    state = null; step(T0, 3000, { battery: 15 }); expect(step(T0 + 181_000, null, { battery: 15 }).mode).toBe('rest');
  });

  it('쉬는 동안 기지국 오차로 위치가 튀어도 그대로 쉰다', () => {
    step(T0, 0); step(T0 + 181_000, null);
    const out = step(T0 + 600_000, 900, { fix: { accuracy: 1200 } });
    expect(out.mode).toBe('rest');
    expect(out.state.current.lat).toBeCloseTo(HOME.lat, 6);
    expect(types()).toEqual([]);
  });

  it('집을 나서 걷다가 돌아오면 출발·도착을 한 번씩 남긴다', () => {
    step(T0, 0); step(T0 + 181_000, null);
    let t = T0 + 3600_000;
    expect(step(t, null, { wake: true }).mode).toBe('active');
    for (let m = 0; m <= 600; m += 20) step(t += 15_000, m);
    for (let m = 600; m >= 0; m -= 20) step(t += 15_000, m);
    expect(types()).toEqual(['leave', 'arrive']);
    const trail = of('trail').at(-1).writes[0];
    expect(trail.update.name).toMatch(/groups\/g1\/tracks\/me_\d{8}_\d\d$/);
    expect(trail.updateMask.fieldPaths).toEqual(['uid', 'day', 'hour']);
    expect(trail.updateTransforms[0].fieldPath).toBe('points');
  });

  it('차로 움직이는 동안은 쉬지 않고, 화면이 꺼져 있으면 12초보다 자주 올리지 않는다', () => {
    let t = T0;
    step(t, 0);
    for (let m = 0; m <= 12_000; m += 75) expect(step(t += 5000, m).mode).toBe('active');
    const times = of('location').map((c) => c.t).slice(4);
    times.slice(1).forEach((x, i) => expect(x - times[i]).toBeGreaterThanOrEqual(12_000));
  });

  it('앱 화면이 열려 있으면 제자리여도 쉬지 않는다', () => {
    step(T0, 0, { foreground: true });
    expect(step(T0 + 600_000, null, { foreground: true }).mode).toBe('active');
  });

  it('공유를 켠 그룹이 없으면 아무것도 올리지 않는다', () => {
    const out = JSON.parse(call(JSON.stringify({ config: { ...config, rooms: [] }, state: null, fix: { lat: 33, lng: 126, accuracy: 5, time: T0 }, now: T0 })));
    expect(out.commits).toEqual([]);
  });
});

it('앱을 닫아 둔 동안 새로 생긴 장소를 읽고, 그 뒤 도착하면 알린다', () => {
  const box = {}; vm.runInNewContext(`${code}\nthis.places = kkiriPlaces;`, box);
  const doc = (id, name, lat, at) => ({ name: `x/places/${id}`, fields: { name: { stringValue: name }, lat: { doubleValue: lat }, lng: { doubleValue: 126.5 }, radius: { integerValue: '100' }, notify: { booleanValue: true }, createdAt: { integerValue: String(at) } } });
  const places = JSON.parse(box.places(JSON.stringify({ documents: [doc('son', '아들 집', north(2000), 9), doc('home', '집', HOME.lat, 1)] })));
  expect(places).toEqual([HOME, { ...HOME, id: 'son', name: '아들 집', lat: north(2000) }]);
  expect(box.places('{}')).toBe('[]');
  expect(box.places('{"error":{}}')).toBe('null');
  const old = config.rooms[0].places;
  step(T0, 0); step(T0 + 60_000, 500, { fix: { speed: 11 } });
  config.rooms[0].places = places;
  let t = T0 + 60_000;
  for (let d = 600; d <= 2000; d += 100) step(t += 9000, d, { fix: { speed: 11 } });
  for (let i = 0; i < 20; i++) step(t += 9000, 2000, { fix: { speed: 0 } });
  config.rooms[0].places = old;
  expect(types()).toContain('arrive');
});
