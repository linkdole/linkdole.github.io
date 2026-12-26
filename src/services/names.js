import { loadSpots } from '../mapStyle.js';
import { SHOPS } from '../shops.js';
import { distanceM } from './geo.js';

/** '(가게) ((Shop))' 처럼 괄호로 싸였거나 뒤에 붙은 풀이를 뗀다 */
export function cleanName(name) {
  const n = String(name || '').trim();
  if (!n) return '';
  const wrapped = n.match(/^\(([^)]+)\)/);
  return (wrapped ? wrapped[1] : n.replace(/\s*\(.*$/, '')).trim();
}

const own = SHOPS.map(({ name, lat, lng }) => ({ name, lat, lng }));
let spots = own;
let job;
async function fill() {
  try {
    const d = await loadSpots();
    spots = own.concat(d.features.map((f) => ({ name: f.properties.name, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })));
  } catch { /* 없으면 인터넷 검색만 쓴다 */ }
}
const ready = () => { job ??= fill(); return job; };
export const spotsNow = () => { ready(); return spots; };

const flat = (s) => s.replace(/\s/g, '').toLowerCase();
/** 앱에 들어 있는 명소·시설 이름에서 찾는다. 띄어쓰기는 가리지 않는다 */
export function findSpots(list, q, near, max = 6) {
  const want = flat(q);
  if (!want) return [];
  return list
    .filter((s) => flat(s.name).includes(want))
    .map((s) => ({ ...s, d: near ? distanceM(near, s) : 0, same: flat(s.name) === want }))
    .filter((s) => !near || s.d < 80_000 || flat(s.name).startsWith(want))   // 먼 고장의 비슷한 이름은 뺀다
    .sort((a, b) => b.same - a.same || a.d - b.d)
    .slice(0, max);
}
export const searchSpots = async (q, near) => { await ready(); return findSpots(spots, q, near); };
/** 지금 자리에서 가까운 곳 */
export const nearSpots = async (near, max = 8) => {
  await ready();
  if (!near) return own.map((s) => ({ ...s, d: 0 }));
  return spots.map((s) => ({ ...s, d: distanceM(near, s) })).filter((s) => s.d < 15_000).sort((a, b) => a.d - b.d).slice(0, max);
};
