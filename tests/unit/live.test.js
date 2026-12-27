import { expect, test } from 'vitest';
import { plan } from '../../src/services/live.js';

const info = { api: 1, bad: ['9.3'] };
const m = (version, native = 1) => ({ version, native, files: ['a b'] });
test('새것만 받고, 되돌린 버전은 건너뛰고, 네이티브가 모자라면 직접 받게 한다', () => {
  expect(plan(m('9.2'), info, '9.1')).toBe('fetch');
  expect(plan(m('9.10'), info, '9.9')).toBe('fetch');
  expect(plan(m('9.1'), info, '9.1')).toBe('none');
  expect(plan(m('9.0'), info, '9.1')).toBe('none');
  expect(plan(m('9.3'), info, '9.1')).toBe('none');
  expect(plan(m('9.2', 2), info, '9.1')).toBe('store');
  expect(plan({ version: '9.2' }, info, '9.1')).toBe('none');
});
