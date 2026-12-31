import { dayKey, dayStart } from './time.js';

/** 가족 기념일. 적은 사람의 문서(members.days)에 두고, 모두의 것을 모아 보여 준다 */
export const DAY_KINDS = [
  { id: 'birth', label: '생일', emoji: '🎂', party: true },
  { id: 'wed', label: '결혼기념일', emoji: '💐', party: true },
  { id: 'memorial', label: '기일', emoji: '🌸' }, // 조용히 날짜만 알린다
  { id: 'other', label: '그 밖의 날', emoji: '⭐' },
];
export const kindOfDay = (id) => DAY_KINDS.find((k) => k.id === id);
const MOST = 40;
const good = (d) => d && typeof d.id === 'string' && kindOfDay(d.kind) && typeof d.name === 'string' && d.name.length <= 14 && (d.name || d.kind === 'wed') && Number.isInteger(d.m) && d.m >= 1 && d.m <= 12 && Number.isInteger(d.d) && d.d >= 1 && d.d <= (d.lunar ? 30 : 31);

export const titleOf = (d) => (d.kind === 'other' ? d.name : `${d.name ? `${d.name} ` : ''}${kindOfDay(d.kind).label}`);
export const dateText = (d) => `${d.lunar ? '음력 ' : ''}${d.m}월 ${d.d}일`;

const moon = (() => {
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' });
    return f.resolvedOptions().calendar === 'dangi' ? f : null;
  } catch { return null; }
})();
export const canLunar = Boolean(moon);
/** 그날의 음력 [월, 일]. 윤달은 null */
export function lunarOf(ms) {
  const t = moon.format(ms).split('/');
  return /^\d+$/.test(t[0]) ? t.map(Number) : null;
}
const DAY = 86_400_000;
const memo = new Map();
/** 다음 그날까지 남은 날수 (오늘이면 0). 음력을 모르는 폰에서는 null */
export function daysLeft(d, now) {
  if (d.lunar && !moon) return null;
  const key = `${dayKey(now)}.${d.lunar ? 'l' : 's'}${d.m}.${d.d}`;
  if (memo.has(key)) return memo.get(key);
  const noon = dayStart(now) + DAY / 2;
  let out = null;
  if (d.lunar) {
    for (let i = 0; i < 400 && out == null; i++) {
      const l = lunarOf(noon + i * DAY);
      if (!l || l[0] !== d.m) continue;
      if (l[1] === d.d) out = i;
      else if (d.d === 30 && l[1] === 29 && lunarOf(noon + (i + 1) * DAY)?.[1] !== 30) out = i; // 그해에 30일이 없으면 그믐날
    }
  } else {
    const y = new Date(now).getFullYear();
    for (const year of [y, y + 1]) {
      const last = new Date(year, d.m, 0).getDate();
      const n = Math.round((new Date(year, d.m - 1, Math.min(d.d, last), 12).getTime() - noon) / DAY);
      if (n >= 0) { out = n; break; }
    }
  }
  memo.set(key, out);
  return out;
}

/** 가족 모두가 적은 날을 가까운 순서로. 같은 날을 두 사람이 적었으면 하나만 */
export function familyDays(members, now) {
  const seen = new Set();
  return members.flatMap((m) => (Array.isArray(m.days) ? m.days : []).filter(good).map((d) => ({ ...d, by: m.id, byName: m.nickname, left: daysLeft(d, now) })))
    .filter((d) => { const k = `${d.kind}.${d.name}.${d.m}.${d.d}.${Boolean(d.lunar)}`; return d.left != null && !seen.has(k) && seen.add(k); })
    .sort((a, b) => a.left - b.left);
}
export const addDay = (mine, d) => [...(Array.isArray(mine) ? mine : []).filter(good), d].slice(-MOST);
export const dropDay = (mine, id) => (Array.isArray(mine) ? mine : []).filter((d) => good(d) && d.id !== id);
export const SOON = 30;
export const leftText = (n) => (n === 0 ? '오늘' : n === 1 ? '내일' : `D-${n}`);
