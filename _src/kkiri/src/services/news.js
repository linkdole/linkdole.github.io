import { answerOf, readRaid, wishOf, wishTime } from './play.js';
import { ago, dayKey } from './time.js';

/** 받침에 맞춰 '이/가' */
export function withGa(name) {
  const c = String(name).trim().slice(-1).charCodeAt(0);
  return `${name}${c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '이' : '가') : '님이'}`;
}
/** 위쪽 소식 띠의 내용 (순수 함수) */
export function newsLine(e) {
  switch (e.type) {
    case 'arrive': return `${e.placeName}에 도착했어요`;
    case 'near': return `${e.placeName}에 곧 도착해요`;
    case 'leave': return `${e.placeName}에서 출발했어요`;
    case 'sosEnd': return 'SOS를 해제했어요';
    default: return e.text;
  }
}
export const agoLabel = (at, now) => { const t = ago(at, now); return t === '방금' ? '방금 전' : t; };

/** 가족이 '다 같이'에서 한 것을 견줄 수 있게 줄인 것 */
export function playMark(m, now) {
  const r = readRaid(m.raid, now);
  const time = wishTime(now);
  return { w: Boolean(time && !time.open && wishOf(m, time.year)), a: answerOf(m, dayKey(now)) ? dayKey(now) : '', r: `${r.day}.${r.n}`, n: r.n, d: r.d, k: r.w };
}
/** 지난번에 본 뒤로 다른 가족이 한 것들 (순수 함수). 처음 보는 사람은 알리지 않는다 */
export function playNews(old, members, uid, now) {
  const out = [];
  for (const m of members) {
    const was = old[m.id];
    if (m.id === uid || !was) continue;
    const is = playMark(m, now);
    if (is.n && is.r !== was.r) out.push(`${withGa(m.nickname)} 대장을 ${is.d - (is.k === was.k ? was.d : 0)}만큼 공격했어요`);
    if (is.w && !was.w) out.push(`${withGa(m.nickname)} 새해 소원을 적었어요`);
    if (is.a && is.a !== was.a) out.push(`${withGa(m.nickname)} 오늘의 질문에 답했어요`);
  }
  return out;
}
