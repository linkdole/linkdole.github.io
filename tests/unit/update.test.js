import { expect, test } from 'vitest';
import { isNewer } from '../../src/services/update.js';
test('새 버전인지', () => {
  expect(isNewer('7.2', 'v7.1')).toBe(true);
  expect(isNewer('7.10', 'v7.9')).toBe(true);
  expect(isNewer('8.0', 'v7.9')).toBe(true);
  expect(isNewer('7.1', 'v7.1')).toBe(false);
  expect(isNewer('7.0', 'v7.1')).toBe(false);
  expect(isNewer(undefined, 'v7.1')).toBe(false);
});
