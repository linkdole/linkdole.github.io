import { distanceM } from './geo.js';
import { FAR_CELL as CELL, hash } from './monsters.js';
import { regionAt } from './regions.js';

/**
 * 커피컵을 잡아라. 방장이 설정에서 켠 그룹에서만 한다.
 * 방장 프로필 cupOn: { at: 시작한 때, off?, gave: { 사람: [준 칸] } }, 내 프로필 cups: [{ k: 1|2칸, t: 잡은 때, p: 자리 }]
 * 컵은 약 500m 칸마다 하루에 한 번 뽑는다. 1.5km쯤 걸으면 다섯 칸을 지난다. 꽝인 자리에는 보통 몬스터가 그대로 있다.
 */
export const GOAL = 17;
export const DAILY = 2;
export const GIFTS = [[3, '커피 한 잔'], [6, '커피 한 잔'], [9, '커피 한 잔'], [12, '랜덤 음료']];
export const PRIZE = '상품권 5만 원';
export const ODDS = { home: [0.1, 0.02], away: [0.15, 0.03] }; // [링크클린컵, 이케이클린컵]
const KINDS = { 1: { id: 'cup1', name: '링크클린컵', art: './cup/link.webp' }, 2: { id: 'cup2', name: '이케이클린컵', art: './cup/ek.webp' } };
export const cupKind = (k) => KINDS[k];
const SEE = 1500; // 귀하니 멀리서도 보인다
const TRIES = 6;
/** 지도에서 보니 물 위나 큰 찻길이던 자리. 같은 칸의 다음 자리로 옮긴다 */
const skipped = new Map();
export const skipCup = (key, at) => skipped.set(key, at + 1);

const near = ({ lat, lng }) => lat > 32.9 && lat < 38.7 && lng > 124.5 && lng < 132;
/** 우리나라인지. 일본(대마도)은 뺀다 */
export const atHome = (p) => near(p) && regionAt(p)?.id !== 'japan';
const dayOf = (t) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/** 내 둘레의 컵 (순수 함수). 가족 모두에게 같은 자리고, 자정마다 바뀐다 */
export function cupsAround({ lat, lng }, now) {
  const [day, out, row0] = [dayOf(now), [], Math.floor(lat / CELL)];
  for (let row = row0 - 4; row <= row0 + 4; row++) {
    const wide = CELL / Math.max(0.05, Math.cos((row * CELL * Math.PI) / 180));
    const col0 = Math.floor(lng / wide);
    for (let col = col0 - 4; col <= col0 + 4; col++) {
      const r = hash(day, row, col, 909);
      const luck = r();
      if (luck >= ODDS.away[0] + ODDS.away[1]) continue;
      // 둘레가 바다인 고장이 많다. 우리나라에서는 땅인 자리만 후보로 삼는다
      const spots = Array.from({ length: TRIES }, () => ({ lat: (row + 0.05 + r() * 0.9) * CELL, lng: (col + 0.05 + r() * 0.9) * wide })).filter((p) => !near(p) || regionAt(p));
      const i = skipped.get(`c${day}.${row}.${col}`) || 0;
      const at = spots[i];
      if (!at) continue;
      const [link, ek] = atHome(at) ? ODDS.home : ODDS.away;
      const k = luck < ek ? 2 : luck < ek + link ? 1 : 0;
      const m = distanceM(at, { lat, lng });
      if (k && m <= SEE) out.push({ key: `c${day}.${row}.${col}`, cup: k, i, ...KINDS[k], ...at, m });
    }
  }
  return out.sort((a, b) => a.m - b.m);
}

/** 지금 이벤트 중인지. 방장의 프로필만 믿는다 */
export function cupEvent(members, ownerUid) {
  const on = members.find((m) => m.id === ownerUid)?.cupOn;
  return on && !on.off && Number.isFinite(on.at) ? { at: on.at, gave: on.gave || {} } : null;
}
export const turnCups = (old, on, now) => { if (!on) return { ...old, off: true }; const { off, ...rest } = old || {}; return { gave: {}, ...rest, at: rest.at || now }; };

/** 모은 칸. 다른 폰이 쓴 값이므로 알아볼 수 있는 것만 읽는다 */
export function readCups(cups, event, now) {
  const log = (Array.isArray(cups) ? cups : []).filter((c) => c && KINDS[c.k] && Number.isFinite(c.t) && typeof c.p === 'string' && c.t >= (event?.at || 0)).sort((a, b) => a.t - b.t);
  const cells = [];
  let doneAt = null;
  for (const c of log) for (let i = 0; i < c.k && cells.length < GOAL; i++) { cells.push(c.k); if (cells.length === GOAL) doneAt = c.t; }
  const today = log.filter((c) => dayOf(c.t) === dayOf(now)).reduce((a, c) => a + c.k, 0);
  return { log, cells, n: cells.length, doneAt, today, got: log.map((c) => c.p), rest: today < DAILY && cells.length < GOAL };
}
/** 컵 하나를 더한다. 이미 잡은 자리거나 오늘 몫을 다 했으면 null */
export function addCup(cups, spot, event, now) {
  const mine = readCups(cups, event, now);
  return mine.rest && !mine.got.includes(spot.key) ? [...mine.log, { k: spot.cup, t: now, p: spot.key }] : null;
}
export const nextGift = (n) => GIFTS.find(([at]) => at > n) || (n < GOAL ? [GOAL, PRIZE] : null);
/** 많이 모은 순서. 먼저 17칸을 채운 사람이 1등이고, 1등만 상품권을 받는다 */
export function cupRank(members, uid, mine, event, now) {
  const list = members.map((m) => ({ m, ...readCups(m.id === uid && mine ? mine : m.cups, event, now) }));
  return list.sort((a, b) => b.n - a.n || (a.doneAt && b.doneAt ? a.doneAt - b.doneAt : 0));
}
export const cupWinner = (rank) => (rank[0]?.n === GOAL ? rank[0] : null);
/** 받을 선물 전부. 방장이 준 것은 gave */
export function giftsDue(rank, event) {
  const first = cupWinner(rank);
  return rank.flatMap((r) => [...GIFTS.filter(([at]) => r.n >= at), ...(r === first ? [[GOAL, PRIZE]] : [])].map(([at, name]) => ({ m: r.m, at, name, gave: Boolean(event.gave[r.m.id]?.includes?.(at)) })));
}
export const giveGift = (on, id, at) => ({ ...on, gave: { ...on.gave, [id]: [...new Set([...(on.gave?.[id] || []), at])] } });
