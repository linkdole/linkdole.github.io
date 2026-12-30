import { expect, test } from 'vitest';
import { addFix, aheadOf, limitAt, overLimit, readCameras, readTile, readZones, roadsNear, schoolZone, zoneAt, zoneText } from '../../src/services/roadLimit.js';

// 북쪽으로 곧은 50 도로와, 그 위를 가로지르는 80 고가
const D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const num = (v) => { let n = v >= 0 ? v * 2 : -v * 2 - 1; let o = ''; while (n >= 32) { o += D[32 + (n & 31)]; n >>= 5; } return o + D[n]; };
const road = (v, name, sure, ...p) => { let [x, y] = [0, 0]; return `${v},${sure},${name},${p.map(([a, b]) => { const s = num(a - x) + num(b - y); [x, y] = [a, b]; return s; }).join('')}`; };
const links = readTile(['연삼로\t\t골목', road(50, 0, 1, [5000, 1000], [5000, 9000]), road(80, 1, 1, [1000, 5000], [9000, 5000]), road(0, 2, 0, [7000, 1000], [7000, 4000]), road(60, 2, 0, [8000, 1000], [8000, 4000])].join('\n'), 1265, 334);
const lim = (...a) => { const r = limitAt(links, ...a); return r && (r.sure ? r.limit : 0); };
const at = (x, y, heading) => ({ lng: 126.5 + x / 1e5, lat: 33.4 + y / 1e5, heading });

test('가까운 도로 중 가는 방향이 맞는 것의 제한 속도', () => {
  expect(lim(at(5005, 3000, 2))).toBe(50);
  expect(lim(at(5005, 5003, 358))).toBe(50); // 고가와 겹친 곳에서도 방향으로 가린다
  expect(lim(at(3000, 5005, 91))).toBe(80);
  expect(lim(at(5005, 3000, 90))).toBe(null);
  expect(lim(at(5060, 3000, 0))).toBe(null); // 도로에서 멀다
  expect(lim(at(7000, 2000, 0))).toBe(0); // 값을 모르는 길
  expect(lim(at(5005, 3000, null))).toBe(null);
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

test('확실하지 않은 길은 알리지 않고, 가족이 고치면 그 값을 쓴다', () => {
  const here = at(8000, 2000, 0);
  expect(limitAt(links, here)).toMatchObject({ road: '골목', limit: 60, sure: false });
  const fix = (limit, t, p = here, road = '골목') => ({ road, limit, lat: p.lat, lng: p.lng, at: t });
  expect(limitAt(links, here, [fix(30, 1), fix(40, 2)])).toMatchObject({ limit: 40, sure: true, fixed: true });
  expect(limitAt(links, here, [fix(40, 2), fix(null, 3)])).toMatchObject({ limit: 60, sure: false }); // 원래대로
  expect(lim(here, [fix(40, 2, at(8000, 2000, 0), '연삼로')])).toBe(0); // 다른 길
  expect(lim(here, [fix(40, 2, at(3000, 5000, 0))])).toBe(0); // 이름은 같아도 멀다
  expect(overLimit({ limit: 50, since: 1, at: 900, over: true }, 0, 80, 1000)).toBe(null);
  expect(addFix([fix(40, 2), fix(50, 1, here, '연삼로')], fix(30, 5)).map((f) => f.limit)).toEqual([30, 50]);
});

test('보호구역은 그 길의 가까운 곳에서만, 어린이를 먼저 알린다', () => {
  const z = readZones('30,s,5000,3000,150,연삼로\n30,c,5000,3050,150,연삼로\n0,c,5000,3000,180,\n30,c,9000,9000,80,', 1265, 334);
  expect(zoneAt(z, at(5000, 3000), '연삼로')).toMatchObject({ limit: 30, kind: 'c' });
  expect(zoneAt(z, at(5000, 3000), '골목')).toMatchObject({ limit: 0 }); // 카메라가 없는 길에서도 학교 앞은 안다
  expect(zoneAt(z, at(5000, 3300), '연삼로')).toBe(null);
  expect(zoneAt(z, at(9000, 9050), '아무 길')).toMatchObject({ kind: 'c' });
});

test('카메라 자리 읽기', () => {
  expect(readCameras('50,5000,3000\n0,1,2', 1265, 334)[0]).toMatchObject({ limit: 50, lat: 33.43, lng: 126.55 });
});

test('앞쪽의 같은 길 카메라만 알린다', () => {
  const c = readCameras('50,5000,3300,연삼로\n30,5000,3200,골목\n60,5000,2800,연삼로\n80,5000,3900,연삼로', 1265, 334);
  expect(aheadOf(c, at(5000, 3000, 0), '연삼로')).toMatchObject({ limit: 50 }); // 옆 골목 것과 지나온 것은 뺀다
  expect(aheadOf(c, at(5000, 3000, 180), '연삼로')).toMatchObject({ limit: 60 });
  expect(aheadOf(c, at(5000, 3310, 0), '연삼로')).toBe(null); // 지나쳤고, 다음 것은 500m 밖
  expect(aheadOf(c, at(5000, 3000, 0), '')).toMatchObject({ limit: 30 });
});

test('위치가 드문드문 와도 확실히 넘으면 바로 알린다', () => {
  let s = overLimit(null, 80, 81, 0);
  s = overLimit(s, 80, 86, 12_000); // 아드님 평화로 녹화 (2026-12-30)
  expect(s.over).toBe(true);
  expect(overLimit(s, 80, 80, 24_000).over).toBe(false);
  expect(overLimit(overLimit(null, 80, 40, 0), 80, 95, 12_000).over).toBe(false); // 갑자기 튄 값
  expect(overLimit(null, 80, 95, 0).over).toBe(false);
});

test('손으로 찍은 자리는 놓인 길을 찾아 붙인다', () => {
  expect(roadsNear(links, at(5030, 3000))).toEqual(['연삼로']); // 갓길 쪽 28m
  expect(roadsNear(links, at(7005, 3000))).toEqual(['골목']);
  expect(roadsNear(links, at(6000, 3000))).toEqual([]);
});

test('학교·유치원 앞은 30 으로 알린다', () => {
  const z = { kind: 'c', limit: 0 };
  expect(schoolZone(z, { limit: 50, sure: false }).limit).toBe(30);
  expect(zoneText(schoolZone(z, { limit: 0, sure: false }))).toBe('어린이');
  expect(schoolZone(z, { limit: 40, sure: true, fixed: true }).limit).toBe(40);
  expect(schoolZone(z, { limit: 60, sure: true }).limit).toBe(0);
  expect(schoolZone(z, { limit: 80, sure: true })).toBe(null);
  expect(schoolZone({ kind: 'c', limit: 50 }, { limit: 60, sure: true }).limit).toBe(50);
});
