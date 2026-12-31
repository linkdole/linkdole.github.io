import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { pickTrail, TRAILS, trailHtml } from '../../src/services/trail.js';

test('꼬리 40가지에 그림과 이름이 있다', () => {
  expect(new Set(TRAILS.map((t) => t.id)).size).toBe(40);
  for (const t of TRAILS) { expect(existsSync(`public/trails/${t.id}.webp`), t.id).toBe(true); expect(t.name).toBeTruthy(); }
  expect(trailHtml('puppy')).toContain('pin-tail puppy step');
  expect(pickTrail({ trail: 'rocket' }, 1, [])).toBe('rocket');
  expect(pickTrail({ trail: '없는것' }, 1, [])).toBe('fire');
});
