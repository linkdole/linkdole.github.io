import { expect, test } from 'vitest';
import { limitAt, overLimit, readTile } from '../../src/services/roadLimit.js';

// 북쪽으로 곧은 50 도로와, 그 위를 가로지르는 80 고가
const D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const num = (v) => { let n = v >= 0 ? v * 2 : -v * 2 - 1; let o = ''; while (n >= 32) { o += D[32 + (n & 31)]; n >>= 5; } return o + D[n]; };
const road = (v, ...p) => { let [x, y] = [0, 0]; return `${v},${p.map(([a, b]) => { const s = num(a - x) + num(b - y); [x, y] = [a, b]; return s; }).join('')}`; };
const links = readTile([road(50, [5000, 1000], [5000, 9000]), road(80, [1000, 5000], [9000, 5000]), road(0, [7000, 1000], [7000, 4000])].join('\n'), 1265, 334);
const at = (x, y, heading) => ({ lng: 126.5 + x / 1e5, lat: 33.4 + y / 1e5, heading });

test('가까운 도로 중 가는 방향이 맞는 것의 제한 속도', () => {
  expect(limitAt(links, at(5005, 3000, 2))).toBe(50);
  expect(limitAt(links, at(5005, 5003, 358))).toBe(50); // 고가와 겹친 곳에서도 방향으로 가린다
  expect(limitAt(links, at(3000, 5005, 91))).toBe(80);
  expect(limitAt(links, at(5005, 3000, 90))).toBe(null);
  expect(limitAt(links, at(5060, 3000, 0))).toBe(null); // 도로에서 멀다
  expect(limitAt(links, at(7000, 2000, 0))).toBe(null); // 값을 모르는 길
  expect(limitAt(links, at(5005, 3000, null))).toBe(null);
});
test('3초 이어서 넘어야 켜지고, 밑으로 내려오면 바로 꺼진다', () => {
  let s = null; const go = (limit, v, t) => { s = overLimit(s, limit, v, t); return s?.over ?? null; };
  expect([go(50, 49, 0), go(50, 56, 1000), go(50, 57, 2000), go(50, 57, 3900), go(50, 57, 4100)]).toEqual([false, false, false, false, true]);
  expect([go(50, 51, 5000), go(null, 53, 7000), go(50, 50, 8000), go(50, 52, 9000), go(50, 52, 15000)]).toEqual([true, true, false, false, false]);
  expect(go(null, 90, 30000)).toBe(null);
  // 80 도로에서 50 도로로 들어오면 줄일 틈 3초를 준다
  s = null; go(80, 78, 0);
  expect([go(50, 70, 1000), go(50, 65, 2500), go(50, 62, 4100)]).toEqual([false, false, true]);
});
