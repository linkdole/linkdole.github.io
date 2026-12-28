import { beforeEach, expect, test, vi } from 'vitest';
import { lineFor } from '../../server/src/message.js';
import { block, blockedIn, mild, unblock, withBlocks } from '../../src/services/block.js';

beforeEach(() => { for (const id of Object.keys(blockedIn('g'))) unblock('g', id); });

test('차단하면 그 사람의 것만 바로 사라지고, 풀면 돌아온다', () => {
  let emit;
  const store = withBlocks({ isDemo: true, subscribeMembers: (g, cb) => { emit = cb; return () => {}; }, subscribeLocations: (g, cb) => { cb({ a: 1, b: 2 }); return () => {}; } });
  const seen = vi.fn(); const locs = vi.fn();
  const off = store.subscribeMembers('g', seen); store.subscribeLocations('g', locs);
  emit([{ id: 'a' }, { id: 'b' }]);
  block('g', 'b', '비');
  expect(seen).toHaveBeenLastCalledWith([{ id: 'a' }]);
  expect(locs).toHaveBeenLastCalledWith({ a: 1 });
  unblock('g', 'b');
  expect(seen).toHaveBeenLastCalledWith([{ id: 'a' }, { id: 'b' }]);
  off(); const n = seen.mock.calls.length; block('g', 'b', '비'); expect(seen.mock.calls.length).toBe(n);
  expect(store.isDemo).toBe(true);
});
test('다른 그룹에는 영향이 없고, 범위가 앞에 오는 구독도 거른다', () => {
  const store = withBlocks({ subscribeEvents: (g, range, cb) => { cb([{ uid: 'b', text: '안녕' }, { uid: 'a', text: '이 병신아' }]); return () => {}; } });
  block('g', 'b', '비');
  const one = vi.fn(); const two = vi.fn();
  store.subscribeEvents('g', { from: 0 }, one); store.subscribeEvents('h', { from: 0 }, two);
  expect(one).toHaveBeenLastCalledWith([{ uid: 'a', text: '이 ○○아' }]);
  expect(two.mock.calls[0][0]).toHaveLength(2);
});
test('보통 말은 가리지 않는다', () => { for (const t of ['시발점이 어디야', '3시 발표', '출시 발표했어', '강아지 새끼 귀여워', '[안녕!|nhi]']) expect(mild(t)).toBe(t); expect(mild('아 씨발')).toBe('아 ○○'); });
test('서버도 차단한 사람의 알림은 보내지 않는다', () => {
  const e = { type: 'msg', uid: 'b', nickname: '비', text: '안녕' };
  expect(lineFor(e, 'a', { blocked: ['b'] })).toBe(null);
  expect(lineFor(e, 'a', { blocked: ['c'] })).toBe('비: 안녕');
  expect(lineFor(e, 'a')).toBe('비: 안녕');
});
