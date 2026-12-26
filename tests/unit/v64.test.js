import { describe, expect, it } from 'vitest';
import { STICKER_ROW, STICKER_SETS, emojiSrc, plainText, splitEmoji } from '../../src/emoji.js';
import { existsSync } from 'node:fs';
import { brain } from '../../src/native/brain.js';
import { regionAt, watchCity } from '../../src/native/regions.js';
import { eventText, shouldToast } from '../../src/services/eventText.js';
import { packNear, unpack } from '../../src/services/packNear.js';
import { packSticker, readSticker } from '../../src/services/sticker.js';
import { lineFor } from '../../server/src/message.js';

const AT = { 제주: [33.4996, 126.5312], 서귀포: [33.2541, 126.56], 서울: [37.5663, 126.978], 인천: [37.4563, 126.7052], 부산: [35.1532, 129.1186], 수원: [37.2636, 127.0286], 오사카: [34.6937, 135.5023], 도쿄: [35.6812, 139.7671] };

describe('좌표로 도시 찾기', () => {
  it.each([['제주', '제주'], ['서귀포', '제주'], ['서울', '서울'], ['인천', '인천'], ['부산', '부산'], ['수원', '수원']])('%s', (k, city) => expect(regionAt(...AT[k])).toEqual({ country: '한국', code: 'KR', city }));
  it('외국', () => {
    expect(regionAt(...AT.오사카)).toEqual({ country: '일본', code: 'JP', city: '오사카' });
    expect(regionAt(...AT.도쿄).city).toBe('도쿄');
    expect(regionAt(34.2, 129.29)).toMatchObject({ code: 'JP' }); // 대마도
    expect(regionAt(21.03, 105.85)).toMatchObject({ country: '베트남', city: '하노이' });
    expect(regionAt(16.05, 108.2)).toMatchObject({ country: '베트남', city: '다낭' });
    expect(regionAt(40.71, -74.0)).toMatchObject({ country: '미국', city: '뉴욕' });
    expect(regionAt(34, 128)).toBe(null); // 남해 바다
  });
});

const MIN = 60_000;
const go = (steps) => {
  let st = null; let now = 1e12; const out = [];
  for (const [where, mins, moving] of steps) for (let i = 0; i <= mins; i++) {
    const r = watchCity(st, { lat: AT[where][0], lng: AT[where][1], accuracy: 20 }, moving, now);
    st = JSON.parse(JSON.stringify(r.state)); now += MIN; if (r.event) out.push(`${r.event.from}>${r.event.to}`);
  }
  return out;
};
describe('다른 도시·나라 도착', () => {
  it('제주에서 서울, 다시 제주', () => expect(go([['제주', 5], ['서울', 5], ['제주', 5]])).toEqual(['제주>서울', '서울>제주']));
  it('서귀포는 같은 제주, 인천은 서울과 가까워 알리지 않는다', () => expect(go([['제주', 5], ['서귀포', 9], ['서울', 9], ['인천', 30], ['서울', 9]])).toEqual(['제주>서울']));
  it('차로 지나가는 동안은 기다린다', () => expect(go([['서울', 5], ['부산', 20, true]])).toEqual([]));
  it('나라가 바뀌면 나라 이름까지', () => expect(go([['제주', 5], ['오사카', 5], ['도쿄', 5], ['서울', 5]])).toEqual(['제주>일본 오사카', '오사카>도쿄', '일본 도쿄>서울']));
  it('앱이 닫혀 있을 때도(네이티브 판단) 기록을 남긴다', () => {
    let state = null; let now = 1e12; const got = [];
    const config = { uid: 'u', projectId: 'p', rooms: [{ gid: 'g', nickname: '아빠', places: [] }] };
    for (const k of ['제주', '서울']) for (let i = 0; i < 8; i++) {
      const r = brain({ config, state, now, fix: { lat: AT[k][0], lng: AT[k][1], accuracy: 10, speed: 0, heading: null, time: now }, battery: 50, charging: false });
      state = JSON.parse(JSON.stringify(r.state)); now += MIN; got.push(...r.commits.filter((c) => c.kind === 'event'));
    }
    expect(got).toHaveLength(1);
    expect(got[0].writes[0].update.fields).toMatchObject({ type: { stringValue: 'msg' }, kind: { stringValue: 'city' }, text: { stringValue: '제주 → 서울 도착' } });
  });
  it('저장했다 읽으면 원래 모양이고 모두에게 뜬다', () => {
    const e = unpack(packNear({ type: 'city', uid: 'a', nickname: '아빠', from: '제주', to: '서울', at: 1 }));
    expect(eventText(e)).toBe('아빠 · 제주 → 서울 도착');
    expect(shouldToast(e, 'b', {}) && shouldToast(e, 'a', {})).toBe(true);
  });
});

describe('이모티콘', () => {
  const all = STICKER_SETS.flatMap((s) => s.list);
  it('고르는 판의 모든 그림이 있다', () => {
    expect(all.length).toBeGreaterThan(180);
    for (const e of [...all, ...STICKER_ROW]) expect(existsSync(`public/${emojiSrc(e)}`), e).toBe(true);
  });
  it('모두 묶어 보내고 되읽는다 (40자 안)', () => {
    for (const e of all) { const t = packSticker(e, 12); expect(t.length).toBeLessThanOrEqual(40); expect(readSticker(t)).toMatchObject({ emoji: e, count: 12 }); }
    expect(readSticker('안녕')).toBe(null);
    const ids = all.filter((e) => e[0] === '[').map((e) => e.split('|')[1]);
    expect(new Set(ids).size).toBe(ids.length); // 이름이 겹치면 다른 그림이 나온다
    expect(splitEmoji('엄마: [새해 복 많이 받으세요|axxnewyear]')[1]).toBe('[새해 복 많이 받으세요|axxnewyear]');
  });
  it('글과 폰 알림', () => {
    expect(splitEmoji('엄마: [안녕!|hi]×3')).toEqual(['엄마: ', '[안녕!|hi]', '×3']);
    expect(plainText('엄마: [안녕!|hi]×3 ❤')).toBe('엄마: 안녕!×3 ❤');
  });
});

describe('알림 서버의 한 줄', () => {
  const e = { uid: 'a', nickname: '엄마', placeId: 'p', placeName: '집', notify: true };
  it('앱과 같은 규칙', () => {
    expect(lineFor({ ...e, type: 'arrive' }, 'b', {})).toBe('엄마 · 집 도착');
    expect(lineFor({ ...e, type: 'arrive' }, 'a', {})).toBe(null);
    expect(lineFor({ ...e, type: 'leave' }, 'b', { p: { on: true, who: { a: 'i' } } })).toBe(null);
    expect(lineFor({ ...e, type: 'msg', kind: 'near' }, 'b', {})).toBe(null);
    expect(lineFor({ ...e, type: 'msg', text: '[안녕!|hi]×3' }, 'b', {})).toBe('엄마: 안녕!×3');
    expect(lineFor({ ...e, type: 'msg', text: '비밀', to: 'c' }, 'b', {})).toBe(null);
    expect(lineFor({ ...e, type: 'msg', kind: 'city', text: '제주 → 서울 도착' }, 'b', {})).toBe('엄마 · 제주 → 서울 도착');
  });
});
