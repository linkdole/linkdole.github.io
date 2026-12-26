import { expect, it, vi } from 'vitest';
vi.mock('leaflet', () => ({ default: {} }));
vi.mock('react-leaflet', () => ({ useMap: () => null }));
const { inKorea } = await import('../../src/components/SatLayer.jsx');
it('국내에서만 국내 위성 사진을 쓴다', () => {
  for (const p of [[33.25, 126.52], [35.15, 129.12], [37.56, 126.97], [37.5, 130.9], [36.0, 129.55], [33.12, 126.27]]) expect(inKorea(...p)).toBe(true);
  for (const p of [[33.59, 130.4], [34.2, 129.29], [34.69, 135.5], [35.68, 139.69], [13.75, 100.5], [40.7, -74]]) expect(inKorea(...p)).toBe(false);
});
