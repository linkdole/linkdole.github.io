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
  expect(run([[0, 5], [10, 2000], [40, 5000], [160, 800], [162, 200], [163, 20], [164, 10], [165, 200], [180, 200], [181, 5], [182, 5]])).toEqual([164]);
});
test('차로 스쳐 지나간 것은 만남이 아니다', () => {
  expect(run([[0, 3000], [10, 3000], [11, 30], [11.1, 30], [11.2, 2000], [12, 3000]])).toEqual([]);
});
test('함께 나서서 앞차와 뒤차로 갈렸다가 다시 붙는 것은 만남이 아니다', () => {
  expect(run([[0, 5], [1, 5], [5, 900], [15, 2500], [30, 6000], [40, 20], [41, 10], [50, 1500], [70, 4000], [100, 10], [101, 10], [130, 3000], [200, 5], [201, 5]])).toEqual([]);
  expect(run([[0, 1500], [10, 3000], [30, 10], [31, 10]])).toEqual([]); // 차 안에서 앱을 처음 켰을 때
});
test('두 사람이 함께 오면 한 번만 축하한다', () => {
  let state = {}; const shown = [];
  for (const [min, a, b] of [[0, 5, 5], [10, 5000, 5000], [200, 5000, 5000], [201, 10, 200], [201.3, 10, 10], [201.5, 10, 10], [202, 10, 10], [203, 10, 10]]) {
    const r = meeting(state, at(0), [{ id: 'a', loc: at(a) }, { id: 'b', loc: at(b) }], [a <= 50 && 'a', b <= 50 && 'b'].filter(Boolean), 1e12 + min * MIN);
    state = r.state; if (r.met.length) shown.push(min);
  }
  expect(shown).toEqual([201.5]);
});

test('쉬던 폰이 뒤늦게 깨어 달리는 차로 건너온 것은 만남이 아니다', () => {
  const go = (steps) => {
    let state = {}; const shown = [];
    for (const [min, d, mine, theirs] of steps) {
      const r = meeting(state, { ...at(0), status: mine }, [{ id: 'mom', loc: { ...at(d), status: theirs } }], d <= 50 ? ['mom'] : [], 1e12 + min * MIN);
      state = r.state; if (r.met.length) shown.push(min);
    }
    return shown;
  };
  expect(go([[0, 5000, 'still', 'still'], [180, 900, 'vehicle', 'still'], [181, 10, 'vehicle', 'vehicle'], [182, 10, 'vehicle', 'vehicle'], [183, 10, 'still', 'still'], [184, 10, 'still', 'still']])).toEqual([]);
  // 데리러 가서 차를 세우고 만난 것은 만남이다
  expect(go([[0, 5000, 'still', 'still'], [180, 900, 'vehicle', 'still'], [181, 10, 'still', 'still'], [181.5, 10, 'still', 'still']])).toEqual([181.5]);
});
