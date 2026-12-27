import { expect, test } from 'vitest';
import { meeting } from '../../src/services/meeting.js';

const at = (north, accuracy = 10) => ({ lat: 33.25 + north / 111195, lng: 126.42, accuracy });
const MIN = 60_000;
/** steps: [분, 엄마 거리, 정확도] */
function run(steps) {
  let state = {}; const shown = [];
  for (const [min, d, acc] of steps) {
    const r = meeting(state, at(0), [{ id: 'mom', loc: at(d, acc) }], d <= 50 ? ['mom'] : [], 1e12 + min * MIN);
    state = JSON.parse(JSON.stringify(r.state));
    if (r.met.length) shown.push(min);
  }
  return shown;
}
test('같이 있다가 GPS 가 어긋난 것은 만남이 아니다', () => {
  expect(run([[0, 5], [1, 5], [2, 180], [20, 200], [21, 5], [22, 5]])).toEqual([]); // 200m 어긋난 채 20분
  expect(run([[0, 5], [1, 5], [2, 900], [3, 900], [4, 5], [5, 5]])).toEqual([]); // 잠깐 멀리 튐
  expect(run([[0, 5], [2, 600, 400], [12, 600, 400], [13, 5], [14, 5]])).toEqual([]); // 오차가 큰 값
});
test('정말 떨어졌다 만나면 한 번만', () => {
  expect(run([[0, 5], [10, 2000], [40, 5000], [60, 800], [62, 200], [63, 20], [64, 10], [65, 200], [80, 200], [81, 5], [82, 5]])).toEqual([64]);
});
test('차로 스쳐 지나간 것은 만남이 아니다', () => {
  expect(run([[0, 3000], [10, 3000], [11, 30], [11.1, 30], [11.2, 2000], [12, 3000]])).toEqual([]);
});
