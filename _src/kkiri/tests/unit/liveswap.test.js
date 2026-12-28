import { expect, test, vi } from 'vitest';
vi.mock('../../src/native/bridge.js', () => ({ isNative: true, tracker: { live: vi.fn(async () => ({ api: 1, bad: [] })), liveFetch: vi.fn(async () => ({})), liveUse: vi.fn(async () => ({})), liveOk: vi.fn(async () => ({})) } }));
test('아이폰처럼 숨김을 늦게 알려도, 안드로이드처럼 바로 알려도 돌아올 때 한 번 바꾼다', async () => {
  vi.useFakeTimers(); vi.setSystemTime(1e12);
  let cb; const doc = { hidden: false, activeElement: null, dlg: null, querySelector: (q) => (q.startsWith('#root') ? {} : doc.dlg), addEventListener: (_, f) => { cb = f; } };
  vi.stubGlobal('document', doc); vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => ({ version: '99.1', native: 1, files: ['a b'] }) })));
  const { startLive } = await import('../../src/services/live.js'); const { tracker } = await import('../../src/native/bridge.js');
  startLive(); await vi.advanceTimersByTimeAsync(8000);
  expect(tracker.liveOk).toHaveBeenCalledTimes(1); expect(tracker.liveFetch).toHaveBeenCalledTimes(1); expect(tracker.liveUse).toHaveBeenCalledTimes(0);
  doc.hidden = true; cb(); await vi.advanceTimersByTimeAsync(3000); doc.hidden = false; cb(); expect(tracker.liveUse).toHaveBeenCalledTimes(0); // 잠깐
  vi.setSystemTime(Date.now() + 22000); doc.dlg = {}; doc.hidden = true; cb(); doc.hidden = false; cb(); expect(tracker.liveUse).toHaveBeenCalledTimes(0); // 창이 떠 있음
  await vi.advanceTimersByTimeAsync(5000); doc.dlg = null; await vi.advanceTimersByTimeAsync(1500); expect(tracker.liveUse).toHaveBeenCalledTimes(1);
  // 받는 일이 돌아온 뒤에야 끝나도 때를 놓치지 않는다
  let done; tracker.liveFetch.mockImplementation(() => new Promise((r) => { done = r; })); tracker.liveUse.mockRejectedValueOnce(new Error('x'));
  vi.setSystemTime(Date.now() + 22000); cb(); await vi.advanceTimersByTimeAsync(3000); // 바꾸기가 거절되면 다시 받는다
  const n = tracker.liveUse.mock.calls.length; vi.setSystemTime(Date.now() + 22000); cb(); await vi.advanceTimersByTimeAsync(4000); expect(tracker.liveUse).toHaveBeenCalledTimes(n);
  done({}); await vi.advanceTimersByTimeAsync(1500); expect(tracker.liveUse).toHaveBeenCalledTimes(n + 1);
});
