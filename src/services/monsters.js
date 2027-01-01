import { distanceM } from './geo.js';
import { LOCALS, localOf, regionAt } from './regions.js';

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
/** 특별한 것들은 sp 그림 한 줄(10칸)에 있다. 대표님이 준 그림. 새해 첫날에만 나오는 다섯 */
export const NEW_YEAR = ['해돋이', '복주머니', '새해 타종', '떡국', '방패연 불꽃'].map((name, i) => ({ id: 2000 + i, at: i, name, event: true }));
/** 대장은 가족 둘이 모여야 잡힌다. 부대장(solo)은 혼자서도 되지만 어렵다. 앞의 둘은 새해 첫날에만 */
export const BOSSES = [['여명의 군주'], ['축제의 파수꾼', true], ['뿔대장'], ['꽃대장'], ['금대장']].map(([name, solo], i) => ({ id: 3000 + i, at: 5 + i, name, boss: true, rare: true, solo: Boolean(solo), event: i < 2 }));
/** 2027년 1월 '양을 잡아라'. 그림은 yang 한 줄(6칸). 황금 양은 희귀처럼 도망가고 세 마리로 친다 */
export const YANG = ['흰 양', '붉은 양', '까만 양', '분홍 양', '목도리 양', '황금 양'].map((name, i) => ({ id: 4000 + i, at: i, name, yang: true, ...(i === 5 && { rare: true }) }));
const [YANG_FROM, YANG_TO] = [new Date(2027, 0, 1).getTime(), new Date(2027, 1, 1).getTime()];
export const isYang = (now) => now >= YANG_FROM && now < YANG_TO;
/** 몇 번째 판인지. 월요일마다 새 판이고, 첫 판은 새해 연휴 사흘(1월 1~3일)이다 */
const FIRST_MONDAY = new Date(2026, 11, 28).getTime();
export const yangRound = (now) => Math.floor((now - FIRST_MONDAY) / (7 * 86_400_000));
export const yangEnd = (now) => FIRST_MONDAY + (yangRound(now) + 1) * 7 * 86_400_000;
/** 끝나고 한 주 동안 1등을 보여 준다 */
export const yangOver = (now) => now >= YANG_TO && now < YANG_TO + 7 * 86_400_000;
export const SPECIAL = [...NEW_YEAR, ...BOSSES, ...YANG];
export const isNewYear = (now) => { const d = new Date(now); return d.getMonth() === 0 && d.getDate() === 1; };
const BY_ID = new Map([...MONSTERS, ...SPECIAL, ...LOCALS].map((m) => [m.id, m]));
export const monster = (id) => BY_ID.get(Number(id));
const POOL = [CUTE, WILD].map((l) => [l.filter((m) => !m.rare), l.filter((m) => m.rare)]);

export const FAST_KMH = 10; // 이 속도부터는 보이기만 하고 잡히지 않는다. 운전 중에 누르지 않게
const REST_MS = 60_000; // 신호에 잠깐 선 사이에 잡지 않게, 다시 느려지고도 이만큼 기다린다
export const REACH = 80; // 이만큼 가까이 가야 잡힌다 (GPS 오차까지)
/** 2027년 첫날 0시~1시. 이때는 춥고 어두워서 집 안에서 보이는 것을 다 잡는다 */
export const cozyHour = (now) => { const d = new Date(now); return isNewYear(now) && d.getFullYear() === 2027 && d.getHours() === 0; };
export const reachNow = (now) => (cozyHour(now) ? 1000 : REACH);
/** 양과 보통 몬스터는 집에만 있어도 하루에 몇 마리는 잡히게 조금 멀리서도 잡힌다 */
export const reachOf = (m, now) => Math.max(m.yang ? 150 : m.rare || m.local || m.boss || m.cup ? 0 : 120, reachNow(now));
const SEE = 300;
/** 희귀는 도망 다닌다: 이 시간 안에 이만큼 눌러야 하고, 놓치면 기회가 줄어든다 */
export const HARD = { taps: 7, ms: 4000, chances: 3 };
/** 대장: 가족이 이만큼 가까이 함께 있어야 하고, 더 여러 번 눌러야 한다 */
export const BOSS = { taps: 20, ms: 8000, chances: 3, quiz: 3, with: 120, fresh: 10 * 60_000 };
const VICE = { taps: 14, ms: 6000, quiz: 2 };
export const ruleOf = (m) => (m.solo ? VICE : m.boss ? BOSS : m.rare ? HARD : { taps: 3 });
const STEP = 0.0011; // 한 칸 약 120m. 1km 걸으면 네댓 마리쯤 만난다
const SLOT = 3 * 3600_000;
/** 새해 첫 한 시간에는 10분마다 새로 나오고, 두 배 넘게 많다 */
const slotOf = (now) => (cozyHour(now) ? Math.floor(now / 600_000) : Math.floor(now / SLOT));

export const FAR_CELL = 0.0045; // 커피컵(cups.js)을 뽑는 칸 약 500m
export function hash(...n) {
  let h = 2166136261;
  for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
/** 내 둘레의 몬스터들 (순수 함수). 가까운 것부터 */
export function monstersAround({ lat, lng }, now) {
  const slot = slotOf(now);
  const [out, span, cozy] = [[], SEE / 111_195, cozyHour(now)];
  for (let row = Math.floor((lat - span) / STEP); row <= Math.floor((lat + span) / STEP); row++) {
    const wide = STEP / Math.max(0.05, Math.cos((row * STEP * Math.PI) / 180));
    const reach = (span * wide) / STEP;
    for (let col = Math.floor((lng - reach) / wide); col <= Math.floor((lng + reach) / wide); col++) {
      const r = hash(slot, row, col);
      const luck = r();
      if (luck > (cozy ? 0.95 : 0.7)) continue;
      const at = { lat: (row + 0.1 + r() * 0.8) * STEP, lng: (col + 0.1 + r() * 0.8) * wide };
      // 고장 몬스터가 있는 곳은 멀리서 온 보람이 있게 더 많이 나온다
      if (!cozy && luck > 0.5 && !regionAt(at)) continue;
      const list = POOL[r() < 0.7 ? 0 : 1][r() < 0.08 ? 1 : 0];
      const m = distanceM(at, { lat, lng });
      const one = list[Math.floor(r() * list.length)];
      // 새해 첫날에는 다섯 중 하나가 새해 몬스터로 바뀐다
      const who = isNewYear(now) && r() < (cozy ? 0.6 : 0.2) ? NEW_YEAR[Math.floor(r() * NEW_YEAR.length)] : one;
      // 그 고장에서는 셋 중 하나 넘게 그 고장 몬스터로 바뀐다. 더 많으면 보통 몬스터가 귀해진다
      const here = m <= SEE && regionAt(at);
      const local = here && r() < 0.38 ? localOf(here, r) : null;
      if (m <= SEE) out.push({ key: `${slot}.${row}.${col}`, ...(local || who), ...at, m });
    }
  }
  return out.sort((a, b) => a.m - b.m);
}
/** 내 둘레의 양들 (순수 함수). 다른 몬스터와 따로 나오고, 가족 모두에게 같은 자리다 */
export function yangAround({ lat, lng }, now) {
  if (!isYang(now)) return [];
  const slot = slotOf(now);
  const [out, row0] = [[], Math.floor(lat / STEP)];
  for (let row = row0 - 3; row <= row0 + 3; row++) {
    const wide = STEP / Math.max(0.05, Math.cos((row * STEP * Math.PI) / 180));
    const col0 = Math.floor(lng / wide);
    for (let col = col0 - 3; col <= col0 + 3; col++) {
      const r = hash(slot, row, col, 2027);
      if (r() > 0.2) continue; // 찻길이나 물에 걸린 것은 빠지므로 넉넉히
      const at = { lat: (row + 0.1 + r() * 0.8) * STEP, lng: (col + 0.1 + r() * 0.8) * wide };
      const who = r() < 0.06 ? YANG[5] : YANG[Math.floor(r() * 5)];
      const m = distanceM(at, { lat, lng });
      if (m <= SEE) out.push({ key: `${slot}.y${row}.${col}`, ...who, ...at, m });
    }
  }
  return out.sort((a, b) => a.m - b.m);
}
/**
 * 지도에 그리는 순서. 한 화면에 몇 마리만 그리므로 한 종류가 자리를 다 차지하지 않게 번갈아 세운다.
 * 대장 → 지금 잡을 수 있는 것 → 먼 것. 그 안에서는 보통·양·보통·지역 차례로, 희귀는 보통 중 맨 앞
 */
export function lineUp(me, now) {
  const mons = monstersAround(me, now).sort((a, b) => Boolean(b.rare) - Boolean(a.rare) || a.m - b.m);
  const sheep = yangAround(me, now);
  const turn = (ok) => {
    const [plain, yang, local] = [mons.filter((m) => !m.local && ok(m)), sheep.filter(ok), mons.filter((m) => m.local && ok(m))];
    const out = [];
    while (plain.length || yang.length || local.length) for (const q of [plain, yang, plain, local]) if (q.length) out.push(q.shift());
    return out;
  };
  const near = (m) => m.m <= reachOf(m, now);
  return [...bossesAround(me, now), ...turn(near), ...turn((m) => !near(m))];
}
const BIG = 0.006; // 대장이 사는 칸 약 670m
export const BOSS_SEE = 700;
/** 내 둘레의 대장들 (순수 함수). 드물고 멀리서도 보인다 */
export function bossesAround({ lat, lng }, now) {
  const slot = slotOf(now);
  const out = [];
  const list = BOSSES.filter((b) => b.event === isNewYear(now));
  const [row0, wideAt] = [Math.floor(lat / BIG), (row) => BIG / Math.max(0.05, Math.cos((row * BIG * Math.PI) / 180))];
  for (let row = row0 - 2; row <= row0 + 2; row++) {
    const wide = wideAt(row);
    const col0 = Math.floor(lng / wide);
    for (let col = col0 - 2; col <= col0 + 2; col++) {
      const r = hash(slot, row, col, 77);
      if (r() > 0.28) continue;
      const at = { lat: (row + 0.1 + r() * 0.8) * BIG, lng: (col + 0.1 + r() * 0.8) * wide };
      const m = distanceM(at, { lat, lng });
      if (m <= BOSS_SEE) out.push({ key: `${slot}.b${row}.${col}`, ...list[Math.floor(r() * list.length)], ...at, m });
    }
  }
  return out.sort((a, b) => a.m - b.m);
}
/** 지금 내 곁에 있는 가족 (대장을 함께 잡을 수 있는 사람) */
export const besideMe = (locations, uid, now) => {
  const me = locations[uid];
  return me ? Object.entries(locations).filter(([id, l]) => id !== uid && now - l.updatedAt < BOSS.fresh && distanceM(l, me) <= BOSS.with).map(([id]) => id) : [];
};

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
  if (cozyHour(now)) return null; // 이때만 밤에도 깨워 둔다
  return h >= 22 || h < 6 ? '밤 10시부터 아침 6시까지는 쉽니다' : null;
}

export const monthOf = (now) => { const d = new Date(now); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`; };
const count = (n) => (Number.isFinite(n) && n > 0 ? Math.min(99_999, Math.floor(n)) : 0);
/** 순위에서 희귀로 세는 것: 희귀와 초희귀(지역 몬스터) */
const top = (id) => Boolean(monster(id).rare || monster(id).local);
/** 다른 폰이 쓴 값이므로 알아볼 수 있는 것만 읽는다 */
export function readMon(mon, now) {
  const all = {};
  for (const [k, v] of Object.entries((mon && typeof mon.all === 'object' && mon.all) || {})) if (monster(k) && count(v)) all[k] = count(v);
  const n = mon?.m === monthOf(now) ? count(mon.n) : 0;
  const rareAll = Object.keys(all).reduce((a, k) => a + (top(k) ? all[k] : 0), 0); // r 을 적기 전(2026-12-30)에 잡은 것
  const bd = { r: Math.min(9, count(mon?.bd?.r)), s: Array.isArray(mon?.bd?.s) ? mon.bd.s.filter((x) => count(x) === x && x > 0) : [] };
  return { m: monthOf(now), n, all, bd, got: Array.isArray(mon?.got) ? mon.got.filter((k) => typeof k === 'string') : [], total: Object.values(all).reduce((a, b) => a + b, 0), kinds: Object.keys(all).filter((k) => k < 2000).length, was: mon?.was && typeof mon.was.m === 'string' ? { m: mon.was.m, n: count(mon.was.n), r: count(mon.was.r) } : null, rares: Math.min(n, count(mon?.r ?? rareAll)) };
}
/** 한 마리를 더한다. 지나간 때의 자리는 버린다. 이미 잡은 자리면 null */
export function catchOne(mon, spot, now) {
  const old = readMon(mon, now);
  if (old.got.includes(spot.key)) return null;
  const slot = spot.key.split('.')[0];
  const yw = addYang(mon, spot.id, now);
  // 달이 바뀌고 처음 잡을 때 지난달 성적을 남긴다 ('우리 가족의 한 달')
  const was = mon?.m && mon.m !== old.m ? { m: mon.m, n: count(mon.n), r: count(mon.r) } : old.was;
  // 배지(열 마리마다 하나, services/badges.js): 지금 열 마리 안의 희귀 수(r)와 별이 붙은 배지 번호(s)
  const [total, rares] = [old.total + 1, old.bd.r + (monster(spot.id).rare ? 1 : 0)];
  const bd = total % 10 ? { r: rares, s: old.bd.s } : { r: 0, s: rares >= 3 ? [...old.bd.s, total / 10] : old.bd.s };
  return { ...(was && { was }), bd, ...(yw && { yw }), m: old.m, n: old.n + 1, r: old.rares + (top(spot.id) ? 1 : 0), all: { ...old.all, [spot.id]: (old.all[spot.id] || 0) + 1 }, got: [...old.got.filter((k) => k.startsWith(`${slot}.`)), spot.key] };
}
/** 큰 그림에서 한 칸만 보여 주는 CSS */
export function cell(id, size, shade = false) {
  if (id >= 5000) return { backgroundImage: `url(${MON_SHEET}${monster(id).sheet}.webp)`, backgroundSize: `${size * 10}px ${size}px`, backgroundPosition: `${-monster(id).at * size}px 0`, ...(shade && { filter: 'grayscale(1)', opacity: 0.6 }) };
  if (id >= 4000) return { backgroundImage: `url(${MON_SHEET}yang${shade ? '-shade' : ''}.webp)`, backgroundSize: `${size * 6}px ${size}px`, backgroundPosition: `${-(id - 4000) * size}px 0` };
  const special = id >= 2000 && monster(id);
  if (special) return { backgroundImage: `url(${MON_SHEET}sp${shade ? '-shade' : ''}.webp)`, backgroundSize: `${size * 10}px ${size}px`, backgroundPosition: `${-special.at * size}px 0` };
  const [sheet, i, cols, rows] = id >= 1000 ? ['b', id - 1000, 20, 14] : ['a', id, 24, 18];
  return { backgroundImage: `url(${MON_SHEET}${sheet}${shade ? '-shade' : ''}.webp)`, backgroundSize: `${size * cols}px ${size * rows}px`, backgroundPosition: `${-(i % cols) * size}px ${-Math.floor(i / cols) * size}px` };
}
export const cellStyle = (id, size, shade) => ({ width: size, height: size, ...cell(id, size, shade) });

/** 그 판의 양 점수. 황금 양은 세 마리로 친다. yw = { w: 판, n, g: 황금, t: 마지막에 잡은 때, was: 지난 판 } */
export function yangScore(mon, w) {
  const y = mon?.yw;
  const at = (x) => ({ n: count(x.n), gold: count(x.g), t: Number.isFinite(x.t) ? x.t : Infinity });
  if (y?.w === w) return at(y);
  if (y?.was?.w === w) return at(y.was);
  // 판을 나누기 전(2027-01-01 아침)에 잡은 것은 첫 판으로 친다
  if (!y && w === 0) return at({ n: YANG.reduce((a, k) => a + count(mon?.all?.[k.id]) * (k.rare ? 3 : 1), 0), g: mon?.all?.[4005], t: mon?.yt });
  return at({});
}
function addYang(mon, id, now) {
  if (!monster(id).yang) return mon?.yw;
  const w = yangRound(now);
  const cur = yangScore(mon, w);
  const before = yangScore(mon, w - 1);
  const gold = monster(id).rare;
  return { w, n: cur.n + (gold ? 3 : 1), g: cur.gold + (gold ? 1 : 0), t: now, ...(before.n && { was: { w: w - 1, n: before.n, g: before.gold, ...(before.t < Infinity && { t: before.t }) } }) };
}
/** 많이 잡은 순서. 같으면 그 수를 먼저 채운 사람이 앞 */
export const yangRank = (members, uid, mine, w) => members.map((m) => ({ m, ...yangScore(m.id === uid && mine ? mine : m.mon, w) })).sort((a, b) => b.n - a.n || (a.t === b.t ? 0 : a.t - b.t));

/** 그 달에 잡은 마릿수. 모르면 0 */
export function monthCount(mon, month) {
  if (mon?.m === month) return { n: count(mon.n), r: count(mon.r) };
  return mon?.was?.m === month ? { n: count(mon.was.n), r: count(mon.was.r) } : { n: 0, r: 0 };
}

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
