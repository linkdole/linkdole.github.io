import { BOSSES } from './monsters.js';
import { addDays, dayKey, dayStart } from './time.js';

/** 다 같이 하기: 새해 소원·온 가족 대장·오늘의 질문. 모두 내 프로필에 붙여 두고 서로 읽는다 (서버 규칙은 그대로) */
export const LONG = 60;
const clean = (t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, LONG) : '');

// ── 새해 소원: { y, t }. 12월 25일부터 적고 1월 1일 0시에 함께 열린다. 1월 내내 볼 수 있다
export function wishTime(now) {
  const d = new Date(now);
  if (d.getMonth() === 11 && d.getDate() >= 25) return { year: d.getFullYear() + 1, open: false, at: new Date(d.getFullYear() + 1, 0, 1).getTime() };
  return d.getMonth() === 0 ? { year: d.getFullYear(), open: true, at: new Date(d.getFullYear(), 0, 1).getTime() } : null;
}
export const wishOf = (m, year) => (m?.wish?.y === year ? clean(m.wish.t) : '');
export const makeWish = (text, year) => ({ y: year, t: clean(text) });

// ── 오늘의 질문: { d, a, p: 어제 것 }. 내가 답해야 다른 가족의 답이 보인다
const QUESTIONS = [
  '오늘 먹은 것 중에 제일 맛있었던 것은?', '요즘 자꾸 듣게 되는 노래는?', '지금 가장 먹고 싶은 음식은?', '올해 가장 기억에 남는 하루는?', '우리 가족이 다 같이 가고 싶은 곳은?',
  '오늘 나를 웃게 한 것은?', '어릴 때 제일 좋아한 간식은?', '하루가 통째로 비면 뭘 하고 싶어?', '우리 가족에게 별명을 붙인다면?', '최근에 새로 알게 된 것은?',
  '우리 집에서 가장 좋아하는 자리는?', '다시 가고 싶은 여행지는?', '요즘 가장 아끼는 물건은?', '엄마 손맛 하면 떠오르는 음식은?', '오늘 하늘은 어땠어?',
  '초능력이 하나 생긴다면?', '가족에게 고마웠던 일 하나는?', '요즘 푹 빠진 것은?', '어릴 때 꿈은 뭐였어?', '비 오는 날에 딱 맞는 음식은?',
  '오늘 가장 많이 한 말은?', '지금 바로 떠난다면 어디로?', '우리 가족이 가장 잘하는 것은?', '최근에 본 것 중 추천하고 싶은 것은?', '아침에 눈 뜨자마자 하는 일은?',
  '내가 만들 수 있는 요리 중 최고는?', '요즘 가장 자주 가는 곳은?', '오늘 하루를 세 글자로 말하면?', '가족 중에 나랑 가장 닮은 사람은?', '받아 본 선물 중 가장 좋았던 것은?',
  '다음 가족 모임에서 먹고 싶은 것은?', '학교 다닐 때 가장 좋아한 과목은?', '스트레스가 풀리는 나만의 방법은?', '동물이 된다면 어떤 동물?', '오늘 걸으면서 본 것 중 기억나는 것은?',
  '요즘 배우고 싶은 것은?', '우리 집 보물 1호는?', '가장 좋아하는 계절과 그 이유는?', '최근에 칭찬받은 일은?', '김밥에 꼭 들어가야 하는 재료는?',
  '가족사진을 다시 찍는다면 어디에서?', '10년 뒤에 나는 뭘 하고 있을까?', '지금 냉장고에 꼭 있었으면 하는 것은?', '어릴 때 가족과 있었던 일 중 하나는?', '오늘 나에게 점수를 준다면 몇 점?',
  '무인도에 하나만 가져간다면?', '요즘 가장 자주 쓰는 이모티콘은?', '제주에서 가장 좋아하는 곳은?', '부산에서 가장 좋아하는 곳은?', '짜장면이야, 짬뽕이야?',
  '가족에게 가르쳐 줄 수 있는 것 하나는?', '최근에 용기를 냈던 일은?', '자기 전에 마지막으로 하는 일은?', '우리 가족을 한마디로 하면?', '이번 주에 꼭 하고 싶은 일은?',
  '길에서 만 원을 주우면 어디에 쓸까?', '가장 오래 쓴 물건은?', '오늘 만난 사람 중 기억나는 사람은?', '다 같이 게임을 한다면 무슨 게임?', '내일의 나에게 한마디 한다면?',
];
const NIGHT_BEFORE = new Date(2026, 11, 30);
export const questionOf = (now) => { const n = Math.round((dayStart(now) - NIGHT_BEFORE.getTime()) / 86_400_000); return QUESTIONS[((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length]; };
export function answerOf(m, day) {
  const a = m?.ask;
  return a?.d === day ? clean(a.a) : a?.p?.d === day ? clean(a.p.a) : '';
}
export function makeAnswer(old, text, now) {
  const [d, was] = [dayKey(now), dayKey(addDays(now, -1))];
  const before = answerOf({ ask: old }, was);
  return { d, a: clean(text), ...(before && { p: { d: was, a: before } }) };
}

// ── 온 가족 대장: { w: 이번 주 월요일, d: 내가 준 힘, day, n: 오늘 공격한 번수, won: [잡은 주] }
export const ROUND_MS = 10_000;
export const ROUNDS = 3;
const [EACH_HP, MOST] = [300, 6];
export const SHARE = 0.6; // 한 사람이 낼 수 있는 힘은 여기까지. 그래서 혼자서는 못 잡는다
export const BONUS = { plain: 10, rare: 30, boss: 50 };
const num = (n) => (Number.isFinite(n) && n > 0 ? Math.min(99_999, Math.floor(n)) : 0);
export const weekOf = (now) => dayKey(addDays(dayStart(now), -((new Date(now).getDay() + 6) % 7)));
export const weekEnd = (now) => addDays(dayStart(now), 7 - ((new Date(now).getDay() + 6) % 7));
export function raidBoss(week) {
  const t = Date.UTC(Number(week.slice(0, 4)), Number(week.slice(4, 6)) - 1, Number(week.slice(6)));
  return BOSSES[2 + (Math.floor(t / 604_800_000) % 3)];
}
/** 다른 폰이 쓴 값이므로 알아볼 수 있는 것만 읽는다 */
export function readRaid(raid, now) {
  const w = weekOf(now);
  const mine = raid?.w === w;
  return { w, d: mine ? num(raid.d) : 0, day: dayKey(now), n: mine && raid.day === dayKey(now) ? num(raid.n) : 0, won: Array.isArray(raid?.won) ? raid.won.filter((x) => /^20\d{6}$/.test(x)).slice(-60) : [] };
}
/** 힘을 보탠다. round 면 오늘 공격 한 번을 쓴 것 */
export function addHit(raid, power, now, round = false) {
  const r = readRaid(raid, now);
  return { ...r, d: r.d + num(power), n: r.n + (round ? 1 : 0) };
}
export const markWon = (raid, now) => { const r = readRaid(raid, now); return { ...r, won: [...new Set([...r.won, r.w])] }; };
/** 이번 주 대장과 가족이 준 힘 (순수 함수) */
export function raidState(members, now) {
  const w = weekOf(now);
  const hp = EACH_HP * Math.min(MOST, Math.max(2, members.length));
  const cap = hp * SHARE;
  const hits = members.map((m) => ({ m, d: Math.min(cap, readRaid(m.raid, now).d) })).sort((a, b) => b.d - a.d);
  const won = [...new Set(members.flatMap((m) => readRaid(m.raid, now).won))].sort();
  const sum = hits.reduce((n, h) => n + h.d, 0);
  const done = won.includes(w) || sum >= hp;
  return { w, boss: raidBoss(w), hp, cap, hits, left: done ? 0 : hp - sum, done, won: done && !won.includes(w) ? [...won, w] : won, fresh: done && !won.includes(w) };
}

/** 오늘 내가 아직 안 한 것 */
export function todo(members, uid, now) {
  const me = members.find((m) => m.id === uid);
  const time = wishTime(now);
  const wish = Boolean(time && !time.open && !wishOf(me, time.year));
  const ask = !answerOf(me, dayKey(now));
  const raid = members.length > 1 && !raidState(members, now).done && readRaid(me?.raid, now).n < ROUNDS;
  return { wish, ask, raid, count: [wish, ask, raid].filter(Boolean).length };
}
