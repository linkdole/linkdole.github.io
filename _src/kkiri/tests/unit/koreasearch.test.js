import { expect, test } from 'vitest';
import { merge } from '../../src/services/koreaSearch.js';

const near = { lat: 33.25, lng: 126.56 };
const it = (title, road, parcel, x, y, bldnm = '') => ({ title, address: { road, parcel, bldnm }, point: { x: String(x), y: String(y) } });

test('주소로 찾으면 같은 건물은 한 줄이 되고, 건물 이름이 있으면 그것을 쓴다', () => {
  const r = merge([[it('', '제주특별자치도 서귀포시 중앙로 105 (서홍동)', '서홍동 440-1', 126.56027, 33.25415), it('', '제주특별자치도 서귀포시 중앙로 105 (서홍동)', '서홍동 440-1', 126.55958, 33.25395, '서귀포시청'), it('', '제주특별자치도 서귀포시 남원읍 하례중앙로 105', '남원읍 하례리 697', 126.62466, 33.2696)]], near);
  expect(r).toHaveLength(2);
  expect(r[0]).toMatchObject({ name: '서귀포시청', title: '서귀포시청' });
  expect(r[1]).toMatchObject({ name: '', title: '제주특별자치도 서귀포시 남원읍 하례중앙로 105' });
  expect(r[1].address).toBe('남원읍 하례리 697');
});

test('좌표가 없는 답은 버리고, 떨어진 같은 이름은 따로 둔다', () => {
  const r = merge([[it('푸르지오', 'ㄱ로 1', '', 126.26, 33.4), it('푸르지오', 'ㄴ로 2', '', 126.9, 33.5), { title: '없음', address: {} }]], near);
  expect(r.map((x) => x.address)).toEqual(['ㄱ로 1', 'ㄴ로 2']);
});
