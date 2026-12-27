import { expect, test } from 'vitest';
import { togetherSpots } from '../../src/services/insights.js';
import { countTalk, josa, weekNo, writeLetter } from '../../src/services/letter.js';
import { koHours, koPhone } from '../../src/services/poi.js';

test('조사와 주고받은 말 세기', () => {
  expect([josa('링크클린', ['이', '가']), josa('링크돌이', ['이', '가']), josa('Tom', ['이', '가'])]).toEqual(['링크클린이', '링크돌이가', 'Tom가']);
  const m = (uid, to) => ({ type: 'msg', uid, to });
  expect(countTalk([m('a'), m('a', 'b'), m('a', 'c'), m('b', 'a'), m('c'), { type: 'arrive', uid: 'a' }], 'a', 'b')).toEqual({ sent: 2, got: 1 });
});
test('기록에 맞는 말씀과 숙제', () => {
  const base = { me: '아빠', you: '딸', spots: [], sent: 0, got: 0, week: 1 };
  expect(writeLetter({ ...base, minutes: 0 })).toMatchObject({ homework: '전화 한 통 하기', stamp: ['조금 더', '놀아요'] });
  expect(writeLetter({ ...base, minutes: null }).homework).toBe('이모티콘 하나 보내기');
  const good = writeLetter({ ...base, minutes: 2000, spots: ['집', '마트'], sent: 2, got: 12 });
  expect(good.stamp).toEqual(['참', '잘했어요']);
  expect(good.say[2]).toContain('딸이 말을 훨씬 많이');
  expect(weekNo(new Date(2026, 11, 28).getTime()) - weekNo(new Date(2026, 11, 27, 23).getTime())).toBe(1);
});
test('함께 있던 장소', () => {
  const H = 3600_000;
  const p = (t, lat) => ({ t, lat, lng: 126.5, v: 0 });
  const places = [{ name: '집', lat: 33.5, lng: 126.5, radius: 100 }, { name: '가게', lat: 33.51, lng: 126.5, radius: 100 }];
  expect(togetherSpots([p(0, 33.5), p(3 * H, 33.51)], [p(0, 33.5), p(3 * H, 33.51)], places, 4 * H)).toEqual(['집', '가게']);
});
test('전화와 영업시간을 우리말로', () => {
  expect([koPhone('+82 64 738 7000'), koPhone('+82-(0)64-738-7000;+82-2-1'), koPhone('abc')]).toEqual(['064-738-7000', '064-738-7000', '']);
  expect([koHours('24/7'), koHours('Mo-Fr 09:00-18:00; Su off'), koHours('sunrise-sunset')]).toEqual(['24시간', '월-금 09:00-18:00, 일 휴무', '']);
});
