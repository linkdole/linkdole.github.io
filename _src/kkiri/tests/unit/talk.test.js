import { expect, test } from 'vitest';
import { talkBetween } from '../../src/services/talk.js';

test('두 사람 사이의 말만 시간 순으로', () => {
  const e = (id, uid, to, at, type = 'msg') => ({ id, uid, to, at, type });
  const list = [e(1, 'me', 'you', 5), e(2, 'you', 'me', 3), e(3, 'you', 'kid', 4), e(4, 'you', undefined, 2), e(5, 'me', undefined, 1), e(6, 'you', 'me', 6, 'arrive')];
  expect(talkBetween(list, 'me', 'you').map((x) => x.id)).toEqual([4, 2, 1]);
});
