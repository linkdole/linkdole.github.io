import { distanceM } from './geo.js';

/** 바탕 지도(OpenStreetMap)에는 있지만 실제로는 없어진 곳. 대표님이 알려 준 곳은 처음부터 뺀다 */
const KNOWN = [{ name: '신시가지주유소', lat: 33.248, lng: 126.519, r: 900, at: 0 }];
const NEAR = 60;
const same = (a, b) => a.name === b.name && distanceM(a, b) < Math.max(a.r || NEAR, b.r || NEAR);
const good = (g) => g && typeof g.name === 'string' && g.name && g.name.length <= 80 && [g.lat, g.lng, g.at].every(Number.isFinite);

/** 가족이 뺀 곳을 모은다. 같은 곳이면 가장 나중에 누른 것이 이긴다 (back = 되돌림) */
export function goneFrom(members) {
  const all = members.flatMap((m) => (Array.isArray(m.gone) ? m.gone : [])).filter(good).map(({ name, lat, lng, at, back }) => ({ name, lat, lng, at, back: back === true }));
  const out = [];
  for (const g of [...all, ...KNOWN].sort((a, b) => b.at - a.at)) if (!out.some((o) => same(o, g))) out.push(g);
  return out.filter((g) => !g.back);
}
/** 내 목록에 하나를 더한다. 같은 곳의 옛것은 버리고 새것부터 80개까지 */
export const addGone = (mine, g) => [g, ...(mine || []).filter((o) => !same(o, g))].slice(0, 80);

/** 지도 거르개: 이름이 같고 그 자리 둘레에 있는 것만 뺀다. 다른 동네의 같은 이름은 남는다 */
export function goneFilter(list, nameOf) {
  return list.map(({ name, lat, lng, r = NEAR }) => {
    const [dy, dx] = [r / 111_000, r / (111_000 * Math.cos((lat * Math.PI) / 180))];
    const ring = [[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy], [lng - dx, lat - dy]];
    return ['!', ['all', ['==', nameOf, name], ['within', { type: 'Polygon', coordinates: [ring] }]]];
  });
}
