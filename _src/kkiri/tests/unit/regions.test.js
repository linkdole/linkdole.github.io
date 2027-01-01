import { expect, it } from 'vitest';
import { catchOne, cell, monster, monstersAround, readMon } from '../../src/services/monsters.js';
import { LOCALS, regionAt, REGIONS } from '../../src/services/regions.js';

it('어느 고장인지 안다', () => {
  const at = (lat, lng) => regionAt({ lat, lng })?.name;
  for (const [name, ...list] of [
    ['제주', [33.4996, 126.5312], [33.2541, 126.5601], [33.9617, 126.2957], [33.5063, 126.9560]],
    ['부산', [35.1532, 129.1187], [35.1152, 129.0422], [35.1796, 128.9382], [35.2445, 129.2222]],
    ['서울', [37.5663, 126.9779], [37.4979, 127.0276], [37.5796, 126.8900]],
    ['인천', [37.4563, 126.7052], [37.4602, 126.4407], [37.7469, 126.4878]],
    ['경기도', [37.2636, 127.0286], [37.3947, 127.1112]],
    ['강원도', [37.7519, 128.8761], [37.8813, 127.7298], [38.2070, 128.5918]],
    ['대전', [36.3504, 127.3845]], ['세종', [36.4800, 127.2890]], ['대구', [35.8714, 128.6014]], ['울릉도·독도', [37.4845, 130.9057], [37.2410, 131.8650]],
    ['충청도', [36.6424, 127.4890], [36.7845, 126.4503]],
    ['전라도', [35.1595, 126.8526], [35.8242, 127.1480], [34.7604, 127.6622], [34.8118, 126.3922]],
    ['경상도', [35.5384, 129.3114], [35.8562, 129.2247], [35.2285, 128.8894]],
    ['일본', [35.6812, 139.7671], [34.6937, 135.5023], [33.5902, 130.4017], [43.0618, 141.3545], [26.2124, 127.6809], [34.2000, 129.2900]],
  ]) for (const p of list) expect([p, at(...p)]).toEqual([p, name]);
  expect(at(48.85, 2.35)).toBeUndefined();
  expect(at(39.03, 125.75)).toBeUndefined();
  expect(at(25.04, 121.56)).toBeUndefined();
});
it('그 고장에서만, 셋 중 하나 넘게 나온다', () => {
  const T = new Date(2027, 2, 3, 12).getTime();
  const many = (lat, lng) => Array.from({ length: 300 }, (_, i) => monstersAround({ lat, lng }, T + i * 3 * 3600_000)).flat();
  const jeju = many(33.4996, 126.5312);
  const local = jeju.filter((m) => m.local);
  expect(local.every((m) => m.local === 'jeju')).toBe(true);
  expect(local.length / jeju.length).toBeGreaterThan(0.3);
  expect(local.length / jeju.length).toBeLessThan(0.46);
  expect(new Set(local.map((m) => m.id)).size).toBe(10);
  const rare = local.filter((m) => m.rare).length / local.length;
  expect(rare).toBeGreaterThan(0.02); expect(rare).toBeLessThan(0.1);
  expect(many(48.85, 2.35).some((m) => m.local)).toBe(false);
});
it('도시에서는 둘레 도의 것도 나오고, 번호와 그림이 겹치지 않는다', () => {
  const now = new Date(2027, 2, 3, 12).getTime();
  const all = (lat, lng) => new Set(Array.from({ length: 900 }, (_, i) => monstersAround({ lat, lng }, now + i * 3 * 3600_000)).flat().filter((m) => m.local).map((m) => m.where));
  expect([...all(37.4563, 126.7052)].sort()).toEqual(['경기도', '인천']);
  expect([...all(37.4845, 130.9057)].sort()).toEqual(['경상도', '울릉도·독도']);
  expect([...all(35.6812, 139.7671)]).toEqual(['일본']);
  expect(LOCALS).toHaveLength(120);
  expect(new Set(LOCALS.map((m) => m.id)).size).toBe(120);
  expect(new Set(LOCALS.map((m) => m.sheet + m.at)).size).toBe(120);
  expect(new Set(LOCALS.map((m) => m.name)).size).toBe(120);
  expect(LOCALS.every((m) => m.say && m.mean)).toBe(true);
  expect(REGIONS.reduce((a, r) => a + r.mons.length, 0)).toBe(120);
});
it('잡으면 도감에 남고 순위에서 희귀로 센다', () => {
  const now = new Date(2027, 2, 3, 12).getTime();
  const mon = catchOne({}, { key: '1.2.3', id: 5000 }, now);
  expect(readMon(mon, now)).toMatchObject({ all: { 5000: 1 }, rares: 1 });
  expect(monster(5009).rare).toBe(true);
  expect(cell(5003, 50)).toMatchObject({ backgroundPosition: '-150px 0' });
  expect(cell(5107, 50).backgroundImage).toContain('japan3.webp');
});
