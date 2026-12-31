import { distanceM } from './geo.js';

/** 차로 달릴 때 뒤로 날리는 꼬리. 그림은 public/trails/{id}.webp (scripts/trails.py) */
const list = (text) => text.split(' ').map((x) => { const [id, name] = x.split(':'); return { id, name: name.replace('_', ' ') }; });
export const TRAIL_TABS = [
  { id: 'glow', label: '반짝반짝', trails: list('fire:불꽃 heart:하트 star:별 rainbow:무지개 bolt:번개 bubble:비눗방울 gold:금덩이 diamond:다이아몬드 crystal:수정 wing:날개 note:음표 smoke:연기') },
  { id: 'nature', label: '자연·간식', trails: list('blossom:벚꽃 maple:단풍 clover:네잎클로버 sprout:새싹 snow:눈송이 wind:회오리 paw:고양이_발 puppy:강아지_발 burger:햄버거 pizza:피자 ice:아이스크림 donut:도넛 candy:사탕 melon:수박 orange:귤') },
  { id: 'play', label: '운동·놀이', trails: list('soccer:축구공 baseball:야구공 basketball:농구공 bowling:볼링공 shoe:운동화 board:보드 tire:바퀴 plane:비행기 rocket:로켓 game:게임기 guitar:기타 camera:카메라 gift:선물') },
];
export const TRAILS = TRAIL_TABS.flatMap((t) => t.trails);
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
  const step = t === 'paw' || t === 'puppy'; // 발자국은 왼발 오른발로 찍는다
  const many = t === 'fire' ? 8 : step ? 6 : 5; // 불꽃만 이어 붙이고, 나머지는 하나하나 알아보게 띄운다
  const bits = X.slice(0, many).map((x, i) => {
    const at = `style="--n:${Math.round((i * 80) / many) / 10};--x:${step ? (i % 2 ? 7 : -7) : x}px"`;
    return `<img ${at} src="./trails/${t}.webp" alt="">`;
  }).join('');
  return `<div class="pin-tail ${t}${step ? ' step' : ''}">${bits}</div>`;
}
