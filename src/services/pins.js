import { menuIcon } from './menuIcon.js';
import { placeTab } from '../config.js';
import { distanceM } from './geo.js';

/** '지도에 표시만': 새로 생긴 가게처럼 이름만 보이는 곳. 장소가 아니라서 도착·출발 알림이 없다 */
const ICON = {
  food: 'food', cafe: 'cafe', mart: 'cart', hospital: 'hospital', library: 'book', church: 'church', temple: 'church', police: 'police', school: 'school', academy: 'school', kids: 'school', work: 'gov', farm: 'park',
  stop: 'bus', station: 'rail', airport: 'air', port: 'ship', fuel: 'fuel', hotel: 'bed', beach: 'beach', peak: 'peak', park: 'park', movie: 'show', sport: 'sport', pool: 'sport',
};
export const pinIcon = (kind, name = '') => menuIcon(name, ICON[kind] || 'shop');
const STORES = ['food', 'cafe', 'mart', 'fuel', 'hotel', 'hair', 'movie', 'hospital'];

export const canPin = (d) => placeTab(d.kind) !== 'home' && !d.cover; // 사진을 올린 장소는 앨범이 달려 있어 바꾸지 않는다
/** 고르지 않았으면, 지도에서 새로 찍은 가게만 '표시만'으로 시작한다 */
export const asPin = (d) => canPin(d) && (d.pin ?? Boolean(d.fresh && STORES.includes(d.kind)));

export const [TRAP, FIXED, SECTION] = ['cam', 'camfix', 'camsec'];
export const SPEEDS = [30, 40, 50, 60, 70, 80, 90, 100];
export const SECTION_SPEEDS = [...SPEEDS.slice(1), 110];
const goodSec = (p) => p.sec && SECTION_SPEEDS.includes(p.limit) && Number.isFinite(p.sec.len) && p.sec.len > 200 && p.sec.len < 31_000 && typeof p.sec.code === 'string' && p.sec.code.length < 9000 && /^[\w-]{8,}$/.test(p.sec.code) && typeof p.sec.name === 'string' && Array.isArray(p.sec.roads) && p.sec.roads.every((r) => typeof r === 'string');
const good = (p) => p && typeof p.id === 'string' && p.id.length < 40 && typeof p.name === 'string' && p.name.trim() && p.name.length <= 20 && typeof p.kind === 'string' && [p.lat, p.lng, p.at].every(Number.isFinite);
/** 가족이 표시한 곳. 같은 것은 가장 나중에 고친 것이 이긴다 (off = 뺐음) */
export function pinsFrom(members) {
  const last = new Map();
  for (const p of members.flatMap((m) => (Array.isArray(m.pins) ? m.pins : [])).filter(good)) if (!(last.get(p.id)?.at >= p.at)) last.set(p.id, p);
  return [...last.values()].filter((p) => p.off !== true && (p.kind !== SECTION || goodSec(p))).map(({ id, name, kind, lat, lng, at, limit, sec }) => ({ id, name, kind, lat, lng, at, ...(kind === FIXED && SPEEDS.includes(limit) && { limit }), ...(kind === SECTION && { limit, sec }) })).sort((a, b) => a.at - b.at);
}
export const addPin = (mine, p) => [p, ...(mine || []).filter((o) => o.id !== p.id)].slice(0, 150);
export const pinData = (pins) => ({ type: 'FeatureCollection', features: pins.map((p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lng, p.lat] }, properties: { pin: p.id, name: p.name, kind: pinIcon(p.kind, p.name) } })) });

/** 가족이 넣은 단속 카메라. TRAP = 이동식이 나오던 자리(at = 마지막으로 본 때), FIXED = 경찰 자료에 없는 고정식(limit = 제한 속도, 모르면 없음) */
export const splitTraps = (pins) => ({ shops: pins.filter((p) => ![TRAP, FIXED, SECTION].includes(p.kind)), traps: pins.filter((p) => p.kind === TRAP || p.kind === FIXED), secs: pins.filter((p) => p.kind === SECTION) });
/** 이미 넣은 자리 둘레(80m)면 새로 만들지 않고 그 자리를 고친다 */
export function trapAt(traps, { lat, lng, at, kind = TRAP, limit }, id) {
  const old = traps.filter((t) => distanceM(t, { lat, lng }) < 80).sort((a, b) => distanceM(a, { lat, lng }) - distanceM(b, { lat, lng }))[0];
  return { id: old?.id || id, name: kind === FIXED ? '고정식 카메라' : '카메라 출몰지역', kind, lat: old?.lat ?? lat, lng: old?.lng ?? lng, at, ...(kind === FIXED && limit && { limit }) };
}
