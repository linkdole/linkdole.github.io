import { addDays, dayKey } from './time.js';

/**
 * 걸음왕 배지 72종. 순서 없이, 저마다의 조건을 채우면 받는다. 그림은 대표님의 '3D 배지 도감' 두 장 (rank/king.webp 6×5, king2.webp 6×7).
 * 하루는 시간대별 걸음 24칸 + 비행기를 탔는지(24번째)로 본다.
 */
const STRIDE = 0.7; // 한 걸음 약 70cm
export const stepsOf = (m) => Math.round(m / STRIDE / 10) * 10;
const at = (k) => new Date(Number(k.slice(0, 4)), Number(k.slice(4, 6)) - 1, Number(k.slice(6)));
const near = (k, n) => dayKey(addDays(at(k).getTime(), n));
const between = (d, a = 0, b = 24) => { let m = 0; if (d) for (let h = a; h < b; h++) m += d[h] || 0; return stepsOf(m); };
export const metersOf = (d) => { let m = 0; if (d) for (let h = 0; h < 24; h++) m += d[h] || 0; return m; };
const WORK = [1, 2, 3, 4, 5];
const best = (c, f) => Math.max(0, ...c.keys.map(f));
/** 이 달의 날들 */
const inMonth = (c, m) => c.keys.filter((k) => k.slice(0, 6) === m);
const months = (c) => [...new Set(c.keys.map((k) => k.slice(0, 6)))];

// 조건 만들기: [목표, 지금 값(c), 설명]
const total = (goal, how) => [goal, (c) => c.total, how];
const day = (goal, how, a, b, week) => [goal, (c) => best(c, (k) => (!week || week.includes(at(k).getDay()) ? between(c.days[k], a, b) : 0)), how];
const hour = (goal, how) => [goal, (c) => best(c, (k) => Math.max(...Array.from({ length: 24 }, (_, h) => between(c.days[k], h, h + 1)))), how];
const row = (n, goal, how) => [n, (c) => { let run = 0; let top = 0; for (const k of c.keys) { run = between(c.days[k]) >= goal ? (between(c.days[near(k, -1)]) >= goal ? run + 1 : 1) : 0; top = Math.max(top, run); } return top; }, how];
const season = (m, goal, how) => [goal, (c) => Math.max(0, ...months(c).filter((x) => Number(x.slice(4)) === m).map((x) => inMonth(c, x).reduce((n, k) => n + between(c.days[k]), 0))), how];
const weekend = (goal, how) => [goal, (c) => best(c, (k) => (at(k).getDay() === 6 ? between(c.days[k]) + between(c.days[near(k, 1)]) : 0)), how];
/** 한 달 안에 그런 날이 며칠 */
const times = (n, goal, how, a, b, week) => [n, (c) => Math.max(0, ...months(c).map((x) => inMonth(c, x).filter((k) => (!week || week.includes(at(k).getDay())) && between(c.days[k], a, b) >= goal).length)), how];
const good = (n, how) => [n, (c) => c.good, how];

const A = [
  ['칼로리왕', total(100_000, '합쳐서 10만 걸음')],
  ['다이어트왕', total(200_000, '합쳐서 20만 걸음')],
  ['지방파괴자', total(300_000, '합쳐서 30만 걸음')],
  ['걷기지존', total(1_500_000, '합쳐서 150만 걸음')],
  ['만보마스터', times(10, 10_000, '한 달에 만 보 10번')],
  ['아침새', day(1000, '아침 7시 전 1천 걸음', 4, 7)],
  ['동네한바퀴', day(2000, '하루 2천 걸음')],
  ['등산왕', day(15_000, '하루 1만 5천 걸음')],
  ['계단정복자', total(400_000, '합쳐서 40만 걸음')],
  ['출근길런', day(1000, '평일 아침 7~9시 1천 걸음', 7, 9, WORK)],
  ['밤의산책자', day(1000, '밤 9시 뒤 1천 걸음', 21, 24)],
  ['비행기모드', [1, (c) => (c.keys.some((k) => c.days[k][24]) ? 1 : 0), '비행기 타고 이동하기']],
  ['꾸준함의신', row(7, 3000, '7일 내내 3천 걸음')],
  ['철인', total(2_000_000, '합쳐서 200만 걸음')],
  ['수분충전', season(7, 30_000, '7월에 3만 걸음')],
  ['스트레칭왕', total(50_000, '합쳐서 5만 걸음')],
  ['러닝머신', hour(5000, '한 시간에 5천 걸음')],
  ['주말러너', weekend(10_000, '토·일 합쳐 1만 걸음')],
  ['펫산책러', [500, (c) => best(c, (k) => Math.min(between(c.days[k], 5, 11), between(c.days[k], 17, 22))), '아침저녁 5백 걸음씩']],
  ['비가와도고', season(6, 30_000, '장마철 6월에 3만 걸음')],
  ['눈길도파커', season(12, 30_000, '12월에 3만 걸음')],
  ['대식가탈출', day(1000, '저녁 7~9시 1천 걸음', 19, 21)],
  ['심장폭발', hour(6000, '한 시간에 6천 걸음')],
  ['칼퇴런', day(1000, '평일 저녁 5~7시 1천 걸음', 17, 19, WORK)],
  ['탐험가', total(700_000, '합쳐서 70만 걸음')],
  ['바람개비', total(150_000, '합쳐서 15만 걸음')],
  ['단짝걷기', [1, (c) => c.pals, '가족과 만나 대장 잡기']],
  ['샐러드중독', total(500_000, '합쳐서 50만 걸음')],
  ['365일성공', good(365, '1천 걸음 걸은 날 365일')],
  ['걷기황제', total(3_000_000, '합쳐서 300만 걸음')],
];
const B = [
  ['기상런', day(2000, '아침 8시 전 2천 걸음', 4, 8)],
  ['밤도깨비', day(500, '밤 10시 뒤 5백 걸음', 22, 24)],
  ['공원투어', total(80_000, '합쳐서 8만 걸음')],
  ['만보왕', day(10_000, '하루 1만 걸음')],
  ['2만보돌파', day(20_000, '하루 2만 걸음')],
  ['한계돌파', day(30_000, '하루 3만 걸음')],
  ['천사걸음', day(1004, '하루 1,004걸음')],
  ['바른자세', good(10, '1천 걸음 걸은 날 10일')],
  ['체력왕', total(800_000, '합쳐서 80만 걸음')],
  ['땀방울훈장', day(8000, '하루 8천 걸음')],
  ['지구한바퀴', total(5_000_000, '합쳐서 500만 걸음')],
  ['우주산책', total(4_000_000, '합쳐서 400만 걸음')],
  ['지치지않아', row(5, 5000, '5일 내내 5천 걸음')],
  ['달빛워커', day(3000, '밤 9시 뒤 3천 걸음', 21, 24)],
  ['가뿐한아침', day(3000, '아침 10시 전 3천 걸음', 4, 10)],
  ['강철다리', total(1_200_000, '합쳐서 120만 걸음')],
  ['칼로리버스터', total(250_000, '합쳐서 25만 걸음')],
  ['폭풍질주', hour(4000, '한 시간에 4천 걸음')],
  ['다리미인', total(350_000, '합쳐서 35만 걸음')],
  ['가족산책', [1, (c) => c.won, '온 가족 대장 잡기']],
  ['출근메이트', times(5, 1000, '한 달에 출근길 5번 걷기', 7, 9, WORK)],
  ['카페투어', day(2000, '주말 낮 1~6시 2천 걸음', 13, 18, [0, 6])],
  ['힐링워크', total(120_000, '합쳐서 12만 걸음')],
  ['강변올레', total(450_000, '합쳐서 45만 걸음')],
  ['단기속성', hour(3000, '한 시간에 3천 걸음')],
  ['백만보클럽', total(1_000_000, '합쳐서 100만 걸음')],
  ['작심삼일타파', row(4, 2000, '4일 내내 2천 걸음')],
  ['월간퍼펙트', [1, (c) => (months(c).some((x) => { const l = new Date(Number(x.slice(0, 4)), Number(x.slice(4)), 0).getDate(); return inMonth(c, x).filter((k) => between(c.days[k]) >= 1000).length === l; }) ? 1 : 0), '한 달 매일 1천 걸음']],
  ['불금러', day(2000, '금요일 저녁 6시 뒤 2천 걸음', 18, 24, [5])],
  ['주말순삭', weekend(20_000, '토·일 합쳐 2만 걸음')],
  ['식후30분', day(1000, '점심 12~2시 1천 걸음', 12, 14)],
  ['수분천재', good(30, '1천 걸음 걸은 날 30일')],
  ['슬로우라이프', total(10_000, '합쳐서 1만 걸음')],
  ['숲속의산책', total(180_000, '합쳐서 18만 걸음')],
  ['계단지옥탈출', total(900_000, '합쳐서 90만 걸음')],
  ['숨은골목길', total(30_000, '합쳐서 3만 걸음')],
  ['눈도장광광', season(1, 30_000, '1월에 3만 걸음')],
  ['낙엽밟기', season(11, 30_000, '11월에 3만 걸음')],
  ['봄바람산책', season(4, 30_000, '4월에 3만 걸음')],
  ['여름더위타파', season(8, 30_000, '8월에 3만 걸음')],
  ['가을전령사', season(10, 30_000, '10월에 3만 걸음')],
  ['황제보행', total(6_000_000, '합쳐서 600만 걸음')],
];
const make = (list, sheet, letter) => list.map(([name, [goal, value, how]], i) => ({ id: `${letter}${i}`, name, sheet, at: i, goal, value, how }));
export const FEATS = [...make(A, 'king', 'a'), ...make(B, 'king2', 'b')];
/** 600만을 넘으면 100만마다 황제보행 2세, 3세 … 끝없이 이어진다 */
const LAST = FEATS.at(-1);
export const heirs = (steps) => Array.from({ length: Math.max(0, Math.floor(steps / 1e6) - 6) + (steps >= LAST.goal ? 1 : 0) }, (_, i) => ({ ...LAST, id: `h${i + 2}`, name: `${LAST.name} ${i + 2}세`, goal: (7 + i) * 1e6, how: `합쳐서 ${700 + i * 100}만 걸음` }));

/**
 * 받은 배지와 남은 배지 (순수 함수)
 * @param ctx { days: { 날: [시간별 m…, 비행기] }, total: 걸음, good: 1천 걸음 넘은 날수, pals: 함께 잡은 대장, won: 온 가족 대장 }
 * @param had 전에 받은 배지 번호
 */
export function judge(ctx, had = []) {
  const c = { pals: 0, won: 0, ...ctx, keys: Object.keys(ctx.days).sort() };
  const got = [];
  const left = [];
  for (const f of [...FEATS, ...heirs(c.total)]) {
    const n = f.value(c);
    if (had.includes(f.id) || n >= f.goal) got.push(f); else left.push({ f, rate: n / f.goal });
  }
  return { got, left: left.sort((a, b) => b.rate - a.rate) };
}
