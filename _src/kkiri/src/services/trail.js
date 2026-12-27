import { distanceM } from './geo.js';

/** 차로 달릴 때 뒤로 날리는 꼬리. 그림은 public/trails/{id}.webp (scripts/places3d.py … trails) */
export const TRAILS = [
  { id: 'fire', name: '불꽃' }, { id: 'heart', name: '하트' }, { id: 'paw', name: '고양이 발자국' }, { id: 'star', name: '별' }, { id: 'blossom', name: '벚꽃' }, { id: 'snow', name: '눈송이' },
  { id: 'note', name: '음표' }, { id: 'clover', name: '네잎클로버' }, { id: 'bubble', name: '비눗방울' }, { id: 'gold', name: '금덩이' }, { id: 'diamond', name: '다이아몬드' },
];
const known = (id) => (TRAILS.some((t) => t.id === id) ? id : 'fire');

/** 지금 보여 줄 꼬리. 특별한 때(셋 이상 한 차, 집에 가는 중)에는 저절로 바뀐다. 빨리 달린다고 주는 상은 두지 않는다 */
export function pickTrail(member, riders, home) {
  if (member.trailFun !== false) {
    if (riders >= 3) return 'diamond';
    if (member.trip && home.some((p) => distanceM(p, member.trip) < 150)) return 'gold';
  }
  return known(member.trail);
}

const X = [-8, 6, -2, 9, -10, 3, 8, -5];
/** 지도 표시와 설정 화면이 같은 모양을 쓴다 */
export function trailHtml(id) {
  const t = known(id);
  const bits = X.map((x, i) => {
    const at = `style="--n:${i};--x:${t === 'paw' ? (i % 2 ? 7 : -7) : x}px"`;
    return t === 'fire' ? `<i ${at}></i>` : `<img ${at} src="./trails/${t}.webp" alt="">`;
  }).join('');
  return `<div class="pin-tail ${t}">${bits}</div>`;
}
