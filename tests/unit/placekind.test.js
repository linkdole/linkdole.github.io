import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { kindFromName, PLACE_KINDS, PLACE_TABS, placeSrc, placeTab } from '../../src/config.js';
import { POI_KIND, poiPlaceKind } from '../../src/services/poi.js';

test('장소 종류마다 그림 파일이 있고 묶음이 맞다', () => {
  for (const k of PLACE_KINDS) {
    expect(existsSync(`public/${placeSrc(k.id)}`), k.id).toBe(true);
    expect(PLACE_TABS.some((t) => t.id === placeTab(k.id))).toBe(true);
  }
  expect(new Set(PLACE_KINDS.map((k) => k.id)).size).toBe(PLACE_KINDS.length);
  for (const [, kind] of Object.values(POI_KIND)) if (kind) expect(PLACE_KINDS.some((k) => k.id === kind), kind).toBe(true);
});
test('이름으로 종류를 짐작한다', () => {
  const want = { 제주국제공항: 'airport', '김포공항 국내선': 'airport', 제주항: 'port', '제주항 연안여객터미널': 'port', 부산역: 'station', '서면역 2번 출구': 'station', '공항 주유소': 'fuel', 새별오름: 'peak', 협재해수욕장: 'beach', 한라도서관: 'library', 제주시외버스터미널: 'stop', '부산역 스타벅스': 'cafe', 제주대학교병원: 'hospital', 해오름어린이집: 'kids', '노형 아이파크 2단지': 'apt', '한라대 기숙사': 'dorm' };
  for (const [name, kind] of Object.entries(want)) expect(kindFromName(name), name).toBe(kind);
  for (const name of ['우리집', '항아리보쌈', '역전할머니맥주', '부산', '', undefined]) expect(kindFromName(name)).toBe(null);
});
test('지도에서 고른 종교 시설은 절과 교회를 가른다', () => {
  expect(poiPlaceKind({ kind: 'church', name: '관음사' })).toBe('temple');
  expect(poiPlaceKind({ kind: 'church', name: '제주영락교회' })).toBe('church');
  expect(poiPlaceKind({ kind: 'air', name: 'CJU' })).toBe('airport');
  expect(poiPlaceKind({ kind: 'sight', name: '성산일출봉' })).toBe('etc');
});
