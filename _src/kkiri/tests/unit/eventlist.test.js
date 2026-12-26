import { expect, test } from 'vitest';
import { tidyEvents } from '../../src/services/eventList.js';

const M = 60_000;
const ev = (type, uid, min, over = {}) => ({ id: `${type}${uid}${min}`, type, uid, nickname: uid, placeId: 'h', placeName: '집', at: min * M, ...over });
test('같이 도착하면 한 줄, 곧 도착은 도착했으면 뺀다', () => {
  const r = tidyEvents([ev('arrive', 'a', 65), ev('arrive', 'b', 65), ev('near', 'a', 62), ev('near', 'c', 62), ev('near', 'b', 62), ev('leave', 'b', 25), ev('leave', 'a', 24), ev('leave', 'c', 10)]);
  expect(r.map((x) => [x.type, x.names.join()])).toEqual([['arrive', 'a,b'], ['near', 'c'], ['leave', 'b,a'], ['leave', 'c']]);
});
test('한 사람이 두 번 오간 것과 한마디는 합치지 않는다', () => {
  const msg = { id: 'm', type: 'msg', uid: 'a', nickname: 'a', text: '응', at: 5 * M };
  expect(tidyEvents([ev('arrive', 'a', 12), ev('leave', 'a', 11), ev('arrive', 'a', 9), msg, { ...msg, id: 'n' }])).toHaveLength(5);
});
