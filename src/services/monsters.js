import { distanceM } from './geo.js';

/**
 * 몬스터 잡기. 서버 없이 '세 시간마다 바뀌는 때 + 지도 칸'으로 정해져서 세계 어디서나 나오고, 가족에게 똑같이 보인다.
 * 잡은 것은 내 프로필(mon)에 붙인다: { m: 이번 달, n: 이번 달 마릿수, r: 그중 희귀, all: { 번호: 마릿수 }, got: [지금 때에 잡은 자리] }
 * 그림은 대표님이 만든 두 장. 앱이 '저절로 업데이트' 때 매번 받지 않게 kkiri 폴더 밖에 둔다.
 */
export const MON_SHEET = 'https://linkdole.github.io/kkiri-mon/v1/';
const OUT = [0, 9, 62, 151, 406, 407, 422]; // 유명한 캐릭터와 닮았거나 그림이 깨진 것
const RARE = new Set([4, 15, 23, 31, 33, 42, 49, 57, 58, 63, 67, 69, 70, 73, 77, 89, 91, 97, 117, 125, 129, 146, 150, 155, 163, 166, 205, 220, 231, 234, 238, 255, 262, 273, 279, 293, 297, 303, 307, 319, 328, 344, 347, 351, 355, 357, 371, 372, 394, 401, 403, 413, 419, 424]);
const RARE_B = new Set([6, 11, 15, 58, 82, 86, 108, 112, 124, 126, 187, 190, 191, 197, 217, 237, 239, 245, 256, 257, 258, 272, 275, 276, 277]);
const FIRST = ['몽', '뿔', '꾸', '콩', '냠', '뽀', '토', '방', '푸', '깨', '모', '초', '루', '까', '동', '빵', '찌', '우', '코', '포', '두', '하', '키', '보'];
const LAST = ['글이', '롱이', '실이', '닥이', '뚱이', '랑이', '쿵이', '꼬미', '룽이', '돌이', '순이', '삐', '몽이', '토리', '쿠쿠', '빙이', '차차', '나리'];
const LAST_B = ['동이', '둥이', '송이', '별이', '두리', '마루', '하니', '뭉치', '포포', '구리', '니니', '울이'];
/** 귀여운 그림(1000번부터, 20×14 칸)이 먼저, 이빨 큰 그림(24×18 칸)이 나중 */
const CUTE = Array.from({ length: 278 }, (_, i) => i).filter((i) => i !== 47).map((i) => ({ id: 1000 + i, name: FIRST[i % 24] + LAST_B[(Math.floor(i / 24) + i) % 12], rare: RARE_B.has(i) }));
const WILD = Array.from({ length: 426 }, (_, i) => i).filter((i) => !OUT.includes(i)).map((i) => ({ id: i, name: FIRST[i % 24] + LAST[(Math.floor(i / 24) + i) % 18], rare: RARE.has(i) }));
export const MONSTERS = [...CUTE, ...WILD];
const BY_ID = new Map(MONSTERS.map((m) => [m.id, m]));
export const monster = (id) => BY_ID.get(Number(id));
const POOL = [CUTE, WILD].map((l) => [l.filter((m) => !m.rare), l.filter((m) => m.rare)]);

export const FAST_KMH = 10; // 이 속도부터는 보이기만 하고 잡히지 않는다. 운전 중에 누르지 않게
const REST_MS = 60_000; // 신호에 잠깐 선 사이에 잡지 않게, 다시 느려지고도 이만큼 기다린다
export const REACH = 80; // 이만큼 가까이 가야 잡힌다 (GPS 오차까지)
const SEE = 300;
/** 희귀는 도망 다닌다: 이 시간 안에 이만큼 눌러야 하고, 놓치면 기회가 줄어든다 */
export const HARD = { taps: 7, ms: 4000, chances: 3 };
const STEP = 0.0011; // 한 칸 약 120m. 1km 걸으면 네댓 마리쯤 만난다
const SLOT = 3 * 3600_000;

function hash(...n) {
  let h = 2166136261;
  for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
/** 내 둘레의 몬스터들 (순수 함수). 가까운 것부터 */
export function monstersAround({ lat, lng }, now) {
  const slot = Math.floor(now / SLOT);
  const [out, span] = [[], SEE / 111_195];
  for (let row = Math.floor((lat - span) / STEP); row <= Math.floor((lat + span) / STEP); row++) {
    const wide = STEP / Math.max(0.05, Math.cos((row * STEP * Math.PI) / 180));
    const reach = (span * wide) / STEP;
    for (let col = Math.floor((lng - reach) / wide); col <= Math.floor((lng + reach) / wide); col++) {
      const r = hash(slot, row, col);
      if (r() > 0.4) continue;
      const at = { lat: (row + 0.1 + r() * 0.8) * STEP, lng: (col + 0.1 + r() * 0.8) * wide };
      const list = POOL[r() < 0.7 ? 0 : 1][r() < 0.08 ? 1 : 0];
      const m = distanceM(at, { lat, lng });
      if (m <= SEE) out.push({ key: `${slot}.${row}.${col}`, ...list[Math.floor(r() * list.length)], ...at, m });
    }
  }
  return out.sort((a, b) => a.m - b.m);
}

let fastAt = 0;
/** 달리는 중(또는 막 멈춘 참)인지. 이때는 구경만 한다 */
export function tooFast(loc, now) {
  if (loc && (loc.speedKmh >= FAST_KMH || loc.status === 'vehicle')) fastAt = now;
  return now - fastAt < REST_MS;
}
/** 지금 왜 안 나오는지. 나올 때면 null */
export function hiddenWhy(loc, now) {
  if (!loc || now - loc.updatedAt > 15 * 60_000) return '내 위치가 잡히면 나옵니다';
  const h = new Date(now).getHours();
  return h >= 22 || h < 6 ? '밤 10시부터 아침 6시까지는 쉽니다' : null;
}

export const monthOf = (now) => { const d = new Date(now); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`; };
const count = (n) => (Number.isFinite(n) && n > 0 ? Math.min(99_999, Math.floor(n)) : 0);
/** 다른 폰이 쓴 값이므로 알아볼 수 있는 것만 읽는다 */
export function readMon(mon, now) {
  const all = {};
  for (const [k, v] of Object.entries((mon && typeof mon.all === 'object' && mon.all) || {})) if (monster(k) && count(v)) all[k] = count(v);
  const n = mon?.m === monthOf(now) ? count(mon.n) : 0;
  const rareAll = Object.keys(all).reduce((a, k) => a + (monster(k).rare ? all[k] : 0), 0); // r 을 적기 전(2026-12-30)에 잡은 것
  return { m: monthOf(now), n, all, got: Array.isArray(mon?.got) ? mon.got.filter((k) => typeof k === 'string') : [], total: Object.values(all).reduce((a, b) => a + b, 0), kinds: Object.keys(all).length, rares: Math.min(n, count(mon?.r ?? rareAll)) };
}
/** 한 마리를 더한다. 지나간 때의 자리는 버린다. 이미 잡은 자리면 null */
export function catchOne(mon, spot, now) {
  const old = readMon(mon, now);
  if (old.got.includes(spot.key)) return null;
  const slot = spot.key.split('.')[0];
  return { m: old.m, n: old.n + 1, r: old.rares + (monster(spot.id).rare ? 1 : 0), all: { ...old.all, [spot.id]: (old.all[spot.id] || 0) + 1 }, got: [...old.got.filter((k) => k.startsWith(`${slot}.`)), spot.key] };
}
/** 큰 그림에서 한 칸만 보여 주는 CSS */
export function cell(id, size, shade = false) {
  const [sheet, i, cols, rows] = id >= 1000 ? ['b', id - 1000, 20, 14] : ['a', id, 24, 18];
  return { backgroundImage: `url(${MON_SHEET}${sheet}${shade ? '-shade' : ''}.webp)`, backgroundSize: `${size * cols}px ${size * rows}px`, backgroundPosition: `${-(i % cols) * size}px ${-Math.floor(i / cols) * size}px` };
}
export const cellStyle = (id, size, shade) => ({ width: size, height: size, ...cell(id, size, shade) });

/** 세 번 다 놓친 희귀. 이 폰에서는 다음에 새로 나올 때까지 보이지 않는다 */
const LOST = 'kkiri:lost';
let misses = null;
const readMisses = () => { if (!misses) { try { misses = JSON.parse(localStorage.getItem(LOST)) || {}; } catch { misses = {}; } } return misses; };
export const isLost = (key) => (readMisses()[key] || 0) >= HARD.chances;
/** 한 번 놓쳤다. 남은 기회를 돌려준다 */
export function miss(key) {
  const slot = `${key.split('.')[0]}.`;
  const n = (readMisses()[key] || 0) + 1;
  misses = { ...Object.fromEntries(Object.entries(misses).filter(([k]) => k.startsWith(slot))), [key]: n };
  try { localStorage.setItem(LOST, JSON.stringify(misses)); } catch { /* 이번에만 */ }
  return Math.max(0, HARD.chances - n);
}
