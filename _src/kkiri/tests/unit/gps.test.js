import { expect, test } from 'vitest';
import { brain } from '../../src/native/brain.js';
import { distanceM } from '../../src/services/geo.js';

const at = (x, y = 0) => ({ lat: 33.4996 + y / 111195, lng: 126.5312 + x / (111195 * 0.83389) });
// '곧 도착'(near)은 저장할 때 msg 로 싼다 (packNear)
/** path(초) → { x, v(m/s), acc }. 앱이 닫혀 있을 때의 판단을 그대로 돌린다 */
function go(path, sec, { step = 6, radius = 100, foreground = false } = {}) {
  let seed = 11; const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 - 0.5; };
  const config = { projectId: 'p', uid: 'u', rooms: [{ gid: 'g', nickname: '나', places: [{ id: 'a', name: '학교', ...at(0), radius, notify: true }] }] };
  let state = null; const events = []; let far = 0; let moving = 0;
  for (let s = 0; s < sec; s += step) {
    const { x, v, acc = 8, off = 0 } = path(s);
    const now = 1_800_000_000_000 + s * 1000;
    const fix = { ...at(x + off + r() * acc, r() * acc), accuracy: acc, speed: v, heading: null, time: now };
    const o = brain({ config, state, fix, now, foreground });
    state = JSON.parse(JSON.stringify(o.state));
    o.commits.filter((c) => c.kind === 'event').forEach((c) => events.push(c.writes[0].update.fields.type.stringValue));
    far = Math.max(far, distanceM(state.current, at(x)));
    moving += state.current.status !== 'still' ? step : 0;
  }
  return { events, far, moving: moving / sec, state };
}
test('차로 지나가기만 하면 도착·출발을 알리지 않는다', () => {
  for (const v of [8, 14, 22]) expect(go((s) => ({ x: -1500 + v * s, v }), 3000 / v).events).toEqual(['msg']);
});
test('차로 와서 멈추거나 걸어 들어오면 도착', () => {
  expect(go((s) => ({ x: Math.min(0, -1500 + 14 * s), v: s < 107 ? 14 : 0 }), 300).events).toEqual(['msg', 'arrive']);
  expect(go((s) => ({ x: Math.min(0, -300 + 1.3 * s), v: s < 230 ? 1.3 : 0 }), 400).events).toEqual(['arrive']);
});
test('GPS 가 흐린 골목에서 걸어도 제자리로 붙잡지 않는다', () => {
  const r = go((s) => ({ x: 5000 + 1.3 * s, v: 1.3, acc: 25 }), 900);
  expect(r.moving).toBeGreaterThan(0.85);
  expect(r.far).toBeLessThan(60);
});
test('지하에서 오차가 큰 값만 와도 얼굴이 튀지 않는다', () => {
  const r = go((s) => (s < 60 ? { x: 2000, v: 0 } : { x: 2000, v: null, acc: 800, off: s % 12 ? 700 : -700 }), 1200, { foreground: true });
  expect(r.far).toBeLessThan(30);
});
test('늦게 도착한 옛 위치로 되돌아가지 않는다', () => {
  const { state } = go((s) => ({ x: 5000 + 14 * s, v: 14 }), 60);
  const now = state.lastFixAt + 6000;
  const o = brain({ config: { projectId: 'p', uid: 'u', rooms: [{ gid: 'g', nickname: '나', places: [] }] }, state, now, fix: { ...at(5000), accuracy: 8, speed: 14, heading: null, time: state.lastFixAt - 50_000 } });
  expect(distanceM(o.state.current, state.current)).toBeLessThan(1);
});
