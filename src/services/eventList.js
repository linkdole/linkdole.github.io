const PLACE = ['near', 'arrive', 'leave'];
const TOGETHER_MS = 6 * 60_000;

/**
 * 알림 기록을 짧게 묶는다 (순수 함수). list 는 최신순.
 * - 도착한 사람의 '곧 도착'은 뺀다.
 * - 같은 곳에 같이 오가면 한 줄로: '링크돌이, 엄마 · 우리집 도착'
 * @returns [{ ...가장 최근 것, names: [...] }]
 */
export function tidyEvents(list) {
  const out = [];
  const arrived = {};
  for (const e of list) {
    if (!PLACE.includes(e.type)) { out.push({ ...e, names: [e.nickname] }); continue; }
    const key = `${e.uid}|${e.placeId || e.placeName}`;
    if (e.type === 'arrive') arrived[key] = e.at;
    if (e.type === 'near' && arrived[key] - e.at < 30 * 60_000) continue;
    const mate = out.findLast((x) => x.type === e.type && x.placeName === e.placeName && !x.uids.includes(e.uid) && x.at - e.at < TOGETHER_MS);
    if (mate) { mate.names.push(e.nickname); mate.uids.push(e.uid); } else out.push({ ...e, names: [e.nickname], uids: [e.uid] });
  }
  return out;
}
export const isTalk = (e) => e.type === 'msg';
