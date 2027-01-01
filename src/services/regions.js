import { JP, KR } from './regionMap.js';

/**
 * 그 고장에 가야만 잡히는 몬스터. 그림(kkiri-mon/v1/<id>.webp, 한 줄 열 칸)이 온 곳부터 mons 를 채우면 열린다.
 * 번호는 5000 + 고장 순서 × 10 + 칸. 순서를 바꾸면 이미 잡은 것이 다른 몬스터가 되므로 뒤에만 더한다.
 * mons: [이름, 잡혔을 때 하는 말, 그 뜻]. 열 번째는 더 드물고 도망 다닌다
 */
export const REGIONS = [
  { id: 'jeju', name: '제주', mark: 'a', mons: [
    ['돌하르방', '무사 영 햄수꽈?', '왜 이러세요?'],
    ['꼬마 해녀', '폭싹 속았수다!', '정말 고생 많으셨어요!'],
    ['조랑말', '놀멍 쉬멍 갑서!', '놀면서 쉬면서 가세요!'],
    ['흑돼지', '경 허지 맙서!', '그러지 마세요!'],
    ['동백이', '나 막 아꼽지양?', '나 아주 귀엽지요?'],
    ['바람 도깨비', '무사 경 재기 왐수꽈?', '왜 그렇게 빨리 오세요?'],
    ['욕심쟁이 문어', '이거 몬딱 내 거우다!', '이거 모두 내 거예요!'],
    ['깜짝 노루', '무사마씸?', '왜요?'],
    ['꼬마 오름', '맨도롱 또똣허우다', '기분 좋게 따뜻해요'],
    ['금빛 산신령 사슴', '혼저 옵서예!', '어서 오세요!'],
  ] },
  { id: 'busan', name: '부산', mark: 'b' },
  { id: 'seoul', name: '서울', mark: 'c' },
  { id: 'gyeonggi', name: '경기도', mark: 'd' },
  { id: 'gangwon', name: '강원도', mark: 'e' },
  { id: 'chungcheong', name: '충청도', mark: 'f' },
  { id: 'jeolla', name: '전라도', mark: 'g' },
  { id: 'gyeongsang', name: '경상도', mark: 'h' },
  { id: 'japan', name: '일본', mark: 'i' },
].map((r, k) => ({ ...r, mons: (r.mons || []).map(([name, say, mean], i) => ({ id: 5000 + k * 10 + i, at: i, name, say, mean, local: r.id, where: r.name, ...(i === 9 && { rare: true }) })) }));
export const OPEN = REGIONS.filter((r) => r.mons.length);
export const SOON = REGIONS.filter((r) => !r.mons.length);
export const LOCALS = OPEN.flatMap((r) => r.mons);
const BY = new Map(REGIONS.map((r) => [r.mark, r]));

const read = new Map(); // 한 번 푼 줄은 다시 풀지 않는다
function markIn(map, lat, lng) {
  const row = Math.floor((lat - map.lat) / map.step);
  const col = Math.floor((lng - map.lng) / map.step);
  map.list ||= map.rows.split('|');
  if (row < 0 || col < 0 || !map.list[row]) return '';
  const key = `${map.step}.${row}`;
  if (!read.has(key)) read.set(key, [...map.list[row].matchAll(/([.a-z])([0-9A-Z]+)/g)].map((m) => [m[1], parseInt(m[2], 36)]));
  let x = 0;
  for (const [mark, n] of read.get(key)) { x += n; if (col < x) return mark === '.' ? '' : mark; }
  return '';
}
/** 그 자리가 어느 고장인지. 모르는 곳이면 null */
export const regionAt = ({ lat, lng }) => BY.get(markIn(KR, lat, lng) || markIn(JP, lat, lng)) || null;
