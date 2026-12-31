import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { expect, test } from 'vitest';
import landmarks from '../../public/landmarks.json';
import { mapStyle } from '../../src/mapStyle.js';
import { EXTRA, FAMOUS, MODELS, modelOf } from '../../src/services/models.js';

test('지도 규칙이 올바르다', () => {
  for (const [m, sat] of [['day', false], ['night', false], ['day', true]]) expect(validateStyleMin(mapStyle(m, sat))).toEqual([]);
});
test('이름으로 모형을 고른다', () => {
  const want = [['제주국제공항', 'air', 'air'], ['묵호항 여객선터미널', 'ship', 'port'], ['우도등대', 'sight', 'udo'], ['울기등대', 'sight', 'light'], ['명동대성당', 'old', 'cathedral'], ['여의도순복음교회', 'old', 'church'], ['해인사', 'old', 'temple'], ['창덕궁', 'old', 'palace'],
    ['강남', 'rail', ''], ['동대구', 'rail', 'rail'], ['남대문시장', 'shop', 'market'], ['전주동물원', 'fun', 'zoo'], ['민속촌', 'fun', ''], ['초콜릿박물관', 'museum', ''], ['장충체육관', 'sport', '']];
  for (const [n, k, m] of want) expect([n, modelOf(n, k)]).toEqual([n, m]);
});
test('스무 명소가 모두 자리에 있고 그림이 있다', () => {
  const names = new Set([...landmarks, ...EXTRA].map((r) => r[0]));
  for (const [n, m] of Object.entries(FAMOUS)) { expect(names.has(n), n).toBe(true); expect(MODELS).toContain(m); }
  const count = {};
  for (const [n, , , k] of [...EXTRA, ...landmarks]) { const m = modelOf(n, k); if (m) { expect(MODELS).toContain(m); count[m] = (count[m] || 0) + 1; } }
  console.log(JSON.stringify(count), Object.values(count).reduce((a, b) => a + b));
});
