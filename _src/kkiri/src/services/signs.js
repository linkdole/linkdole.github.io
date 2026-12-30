import { tileCache } from './roadLimit.js';

/** 도로 표지판 자리 (scripts/road_signs.py). 국토교통부 표준노드링크의 회전 정보·터널·높이·무게 제한과 어린이보호구역. 우리나라만 있다 */
export const SIGN_ZOOM = 15.8; // 화면 배율. 바탕 지도(mapStyle)의 배율은 이보다 1 작다
const ICON = { L: 'left', R: 'right', S: 'straight', U: 'uturnok', T: 'tunnel', C: 'children', H: 'height', W: 'weight' };
const ORDER = 'HWLRSTCU'; // 겹치면 앞의 것이 남는다. 못 가는 길을 먼저 알린다
export const readSigns = (text, x0, y0) => text.split('\n').filter(Boolean).map((line) => {
  const [k, x, y, v] = line.split(',');
  return { icon: ICON[k] && `sign-${ICON[k]}${v ? `-${v}` : ''}`, order: ORDER.indexOf(k), lng: x0 / 10 + x / 1e5, lat: y0 / 10 + y / 1e5 };
}).filter((s) => s.icon);
let ready = null;
export const onSigns = (fn) => { ready = fn; return () => { if (ready === fn) ready = null; }; };
const tile = tileCache('sign/', readSigns, () => ready?.());
export function signsIn({ south, west, north, east }) {
  const list = [];
  for (let x = Math.floor(west * 10); x <= Math.floor(east * 10); x++) for (let y = Math.floor(south * 10); y <= Math.floor(north * 10); y++) list.push(...tile(y / 10 + 0.05, x / 10 + 0.05));
  return { type: 'FeatureCollection', features: list.filter((s) => s.lat > south && s.lat < north && s.lng > west && s.lng < east).map((s) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [s.lng, s.lat] }, properties: { icon: s.icon, order: s.order } })) };
}
