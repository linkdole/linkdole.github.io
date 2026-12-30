import { expect, test } from 'vitest';
import { pickBubbles } from '../../src/services/bubbles.js';

const S = 1000;
const msg = (id, uid, at, text = id) => ({ id, type: 'msg', uid, at, text });
test('한마디는 처음 본 때부터 20초만 보이고, 지난 것이 되살아나지 않는다', () => {
  const list = [msg('n', 'a', 100 * S), msg('old', 'a', 90 * S)];
  const one = pickBubbles(list, {}, 105 * S);
  expect(one.bubbles).toMatchObject({ a: { text: 'n' } });
  expect(one.wait).toBe(20 * S);
  expect(pickBubbles(list, one.seen, 124 * S).bubbles).toMatchObject({ a: { text: 'n' } });
  const gone = pickBubbles(list, one.seen, 126 * S);
  expect(gone.bubbles).toEqual({});
  expect(pickBubbles(list, gone.seen, 200 * S).bubbles).toEqual({});
});
test('늦게 열어도 10분 안이면 한 번 보이고, 새 말은 다시 보인다', () => {
  expect(pickBubbles([msg('n', 'a', 0)], {}, 500 * S).bubbles).toMatchObject({ a: { text: 'n' } });
  expect(pickBubbles([msg('n', 'a', 0)], {}, 601 * S).bubbles).toEqual({});
  expect(pickBubbles([msg('m', 'a', 50 * S), msg('n', 'a', 0)], { n: 0 }, 51 * S).bubbles).toMatchObject({ a: { text: 'm' } });
});
test('도착 소식도 말풍선으로 뜬다', () => {
  const arrive = { id: 'x', type: 'arrive', uid: 'a', at: 60 * S, placeName: '집' };
  expect(pickBubbles([arrive, msg('n', 'a', 50 * S)], {}, 61 * S).bubbles).toEqual({ a: { text: '집 도착!', at: 60 * S } });
});
