import SPOTS from './carSpots.json';
import { distanceM } from './geo.js';

/** 차로 달릴 때 얼굴이 타는 차. 그림은 public/cars/{id}.webp, 지붕 자리는 carSpots.json (scripts/cars.py) */
const NAMES = [
  '노랑이', '바다 배달차', '주황 왜건', '빨강이', '초록 트럭', '딸기 버스', '포도차', '모래차', '레몬차', '하늘 배달차', '민트 왜건', '홍당무',
  '방울차', '공룡차', '로켓차', '파도차', '꼬마 제트', '토끼차', '밤하늘차', '추억차', '우주 방울', '번개차', '자두차', '새싹차',
  '귤차', '주전자차', '치즈차', '운동화차', '햄버거차', '오리차', '토스터차', '잠수함차', '도토리차', '연필차',
];
const BASIC = 12; // 안 고른 사람에게 정해 주는 차는 이 안에서. 바꾸면 가족들 차가 한꺼번에 바뀐다
/** 지도에서 위에서 본 모습으로 달리는 차의 너비(px, 길이는 모두 TOP_H). 그림은 public/cars/top (scripts/topcars.py). 재미있는 차는 위에서 보면 무엇인지 몰라 옆모습 그대로 둔다 */
const TOP_H = 80;
const TOP_W = [120, 141, 131, 121, 127, 134, 139, 140, 120, 145, 123, 122, 144, 146, 147, 149, 150, 151, 145, 135, 154, 148, 140, 148].map((w) => Math.round(w / 3));
export const CARS = NAMES.map((name, i) => ({ id: i + 1, name, src: `./cars/${i + 1}.webp`, ...SPOTS[i], ...(TOP_W[i] && { over: { src: `./cars/top/${i + 1}.webp`, w: TOP_W[i], h: TOP_H } }) }));

export const CAR_TABS = [
  { id: 'cute', label: '귀여운 차', cars: CARS.slice(0, 12) },
  { id: 'sport', label: '스포츠카', cars: CARS.slice(12, 24) },
  { id: 'fun', label: '재미있는 차', cars: CARS.slice(24) },
];

const JAM_MS = 60_000; // 길이 막혀 걷는 속도로 갈 때
const STOP_MS = 180_000; // 신호·주유

/** 고른 차 번호. 안 골랐으면 사람마다 하나씩 정해 주고, 0(얼굴 그대로)이면 null */
export function carOf(member) {
  if (member.car === 0) return null;
  if (CARS[member.car - 1]) return member.car;
  let n = 7;
  for (const c of String(member.id || '')) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return (n % BASIC) + 1;
}

/** 여럿이 탄 차: 직접 고른 사람의 차가 먼저. 누가 앞에 보이든 차는 바뀌지 않는다 */
export function sharedCar(list) {
  const sorted = [...list].sort((a, b) => (a.id < b.id ? -1 : 1));
  const own = sorted.find((m) => CARS[m.car - 1]) || sorted.find((m) => m.car !== 0);
  return own ? carOf(own) : null;
}

/** 지금 차에 타고 있는 사람: { id: { t, lat, lng } }. 신호에 잠깐 서거나 길이 막혀도 내린 것으로 보지 않는다 */
export function inCars(before, locations, now) {
  const out = {};
  for (const [id, l] of Object.entries(locations)) {
    const was = before[id];
    if (l.status === 'vehicle') out[id] = { t: l.updatedAt, lat: l.lat, lng: l.lng };
    else if (was && !l.settled && now - was.t < (l.status === 'walk' ? JAM_MS : STOP_MS) && distanceM(was, l) < 150) out[id] = was;
  }
  return out;
}

const PARK_MS = 60_000; // 차가 선 뒤 이만큼 지나야 내린 것으로 본다
/** 마지막으로 차로 달린 때: { id: ms } */
export function lastDrive(before, locations) {
  const out = { ...before };
  for (const [id, l] of Object.entries(locations)) if (l.status === 'vehicle') out[id] = Math.max(out[id] || 0, l.updatedAt);
  return out;
}
export const justDrove = (drove, now) => Object.keys(drove).filter((id) => now - drove[id] < PARK_MS);

/** 지붕 위에 나란히 앉는 얼굴 자리(px). 앞에 앉은 사람부터 뒤로 */
export function seats(car, count) {
  const n = Math.min(4, count);
  const size = 22;
  const step = 19;
  const front = car.roof * car.w + ((n - 1) * step) / 2;
  return Array.from({ length: n }, (_, i) => ({ size, left: Math.round(front - i * step - size / 2), top: car.top + 3 - size }));
}

/** 위에서 본 차의 지붕 자리: 가운데 점(px)과 크기. 둘·셋은 앞뒤로, 넷은 두 줄로 */
export function topSeats({ w, h }, count) {
  const n = Math.min(4, count);
  const [x, y] = [w / 2, h * 0.52];
  if (n === 4) return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ size: 21, x: x + a * 10, y: y + b * 10 }));
  const size = [28, 24, 21][n - 1];
  return Array.from({ length: n }, (_, i) => ({ size, x, y: y + (i - (n - 1) / 2) * (size - 2) }));
}

/** 58px 표시의 바닥에서 차와 얼굴 꼭대기까지. 속도 숫자와 말풍선은 그 위에 놓는다 */
export const carUp = (id) => { const c = CARS[id - 1]; return c.over ? 29 + c.over.h / 2 + 2 : Math.round(29 + c.h / 2 + Math.max(0, 19 - c.top)); };

export function carHtml(id, faces) {
  const car = CARS[id - 1];
  if (car.over) {
    const { src, w, h } = car.over;
    // 차는 --car 만큼 돌고, 얼굴은 그만큼 되돌려 늘 바로 서 있다
    return `<div class="pin-car top" style="width:${w}px;height:${h}px"><div class="turn"><img class="car" src="${src}" alt="">${topSeats(car.over, faces.length).map((s, i) => `<div class="seat" style="left:${s.x}px;top:${s.y}px;z-index:${9 - i}"><div class="pin-face" style="--c:${faces[i].color};width:${s.size}px;height:${s.size}px;font-size:${Math.round(s.size * 0.64)}px">${faces[i].html}</div></div>`).join('')}</div></div>`;
  }
  const at = seats(car, faces.length);
  return `<div class="pin-car" style="width:${car.w}px;height:${car.h}px"><img class="car" src="${car.src}" alt="">${at.map((s, i) => `<div class="pin-face" style="--c:${faces[i].color};left:${s.left}px;top:${s.top}px;width:${s.size}px;height:${s.size}px;z-index:${9 - i}">${faces[i].html}</div>`).reverse().join('')}</div>`;
}
