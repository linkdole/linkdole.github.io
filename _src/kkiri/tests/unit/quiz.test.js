import { expect, test } from 'vitest';
import { ALL_QUIZ, familyQuiz, pickQuiz } from '../../src/services/quiz.js';

test('문제마다 서로 다른 보기 셋, 같은 문제는 없다', () => {
  for (const { q, a } of ALL_QUIZ) expect(new Set(a).size, q).toBe(3);
  expect(new Set(ALL_QUIZ.map((x) => `${x.q}${x.art}`)).size).toBe(ALL_QUIZ.length);
});
test('겹치지 않게 뽑고 보기에 답이 있다', () => {
  for (let i = 0; i < 50; i++) {
    const l = pickQuiz(3, { family: [{ q: '가족', a: ['a', 'b', 'c'] }], newYear: i % 2 });
    expect(new Set(l.map((x) => x.q)).size).toBe(3);
    expect(l.some((x) => x.q === '가족')).toBe(true);
    for (const x of l) expect(x.options).toContain(x.answer);
  }
});
test('가족 문제는 답이 뚜렷할 때만', () => {
  const now = Date.now();
  const members = ['a', 'b', 'c', 'd'].map((id) => ({ id, nickname: id }));
  const at = (km) => ({ lat: 33.2 + km / 111, lng: 126.5, updatedAt: now });
  const base = { members, uid: 'a', now, locations: { a: at(0), b: at(1), c: at(2), d: at(9) } };
  const l = familyQuiz({ ...base, counts: { b: 5, c: 2 } });
  expect(l.map((x) => x.a[0])).toEqual(['b', 'd']);
  expect(familyQuiz({ ...base, locations: { a: at(0) }, counts: { b: 5, c: 5 } })).toEqual([]);
});
