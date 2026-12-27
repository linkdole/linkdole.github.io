import { TRACK_KEEP_DAYS } from '../config.js';
import { regionAt } from '../native/regions.js';
import { distanceM } from './geo.js';
import { placeNear } from './insights.js';
import { addDays, dayKey, dayStart } from './time.js';

const HOUR = 3600_000;
const SAME_M = 300;

/**
 * 밤 12시~아침 6시에 3시간 넘게 머문 자리 = 그날 잔 곳. (순수 함수)
 * 멈춰 있으면 점이 안 쌓이므로, 다음 점이 가까이에서 다시 생겼을 때만 그 사이를 거기 있었던 것으로 본다. 다음 점이 아직 없으면 그 밤은 정하지 않는다.
 * @param points 시간순 경로. 마지막에 지금 위치를 붙여 주면 오늘 아침까지 알 수 있다
 * @returns { 'YYYYMMDD'(잠든 날 저녁): { lat, lng } }
 */
export function nightSpots(points) {
  const out = {};
  if (points.length < 2) return out;
  for (let day = addDays(dayStart(points[0].t), -1); day < points.at(-1).t; day = addDays(day, 1)) {
    const from = addDays(day, 1);
    const to = from + 6 * HOUR;
    const spots = [];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const ms = Math.min(b.t, to) - Math.max(a.t, from);
      if (ms <= 0 || b.t - a.t > 72 * HOUR || distanceM(a, b) > 500) continue;
      const hit = spots.find((s) => distanceM(s, a) < SAME_M);
      if (hit) { hit.ms += ms; if (ms > hit.best) Object.assign(hit, { best: ms, lat: a.lat, lng: a.lng }); } else spots.push({ lat: a.lat, lng: a.lng, ms, best: ms });
    }
    const top = spots.sort((x, y) => y.ms - x.ms)[0];
    if (top?.ms >= 3 * HOUR) out[dayKey(day)] = { lat: Number(top.lat.toFixed(5)), lng: Number(top.lng.toFixed(5)) };
  }
  return out;
}

/** 여러 사람의 밤을 자리별로 모은다. 등록한 장소면 그 이름으로. 많이 잔 곳부터 */
export function groupNights(list, places) {
  const groups = [];
  for (const n of list) {
    const place = placeNear(places, n);
    const g = groups.find((x) => (place ? x.place?.id === place.id : !x.place && distanceM(x, n) < SAME_M));
    if (g) g.nights.push(n);
    else groups.push({ id: place?.id || `${n.lat},${n.lng}`, place, lat: place?.lat ?? n.lat, lng: place?.lng ?? n.lng, nights: [n] });
  }
  return groups.map((g) => {
    const r = g.place ? null : regionAt(g.lat, g.lng);
    return {
      ...g, count: g.nights.length, last: g.nights.reduce((a, n) => (n.day > a ? n.day : a), ''), who: [...new Set(g.nights.map((n) => n.uid))],
      name: g.place?.name || (r ? (r.code === 'KR' ? r.city : [r.country, r.city].filter(Boolean).join(' ')) : '') || '이름 모르는 곳',
    };
  }).sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1));
}
/** { uid: { day: {lat,lng} } } → 한 줄 목록. 보관 기간이 지난 밤은 뺀다 */
export function flatNights(byUser, uids) {
  const oldest = dayKey(addDays(Date.now(), -TRACK_KEEP_DAYS));
  return uids.flatMap((uid) => Object.entries(byUser[uid] || {}).filter(([day]) => day >= oldest).map(([day, p]) => ({ uid, day, ...p })));
}

/** 내가 잔 곳을 찾아 저장한다. 아침 6시가 지난 뒤 하루 한 번. 어젯밤을 아직 모르면 3시간 뒤에 다시 본다 */
export async function saveMyNights(store, gid, uid, here) {
  const now = Date.now();
  const today = dayStart(now);
  if (now < today + 6 * HOUR) return;
  const key = `kkiri.nights.${gid}.${uid}`;
  let was = null;
  try { was = JSON.parse(localStorage.getItem(key)); } catch { /* 처음부터 본다 */ }
  if (was?.day === dayKey(today) && (was.ok || now - was.at < 3 * HOUR)) return;
  const remember = (ok) => { try { localStorage.setItem(key, JSON.stringify({ day: dayKey(today), at: now, ok })); } catch { /* 다음에 또 본다 */ } };
  remember(false);
  // 처음에는 지난 한 달, 그다음부터는 며칠만 읽는다
  const days = Array.from({ length: was ? 5 : 30 }, (_, i) => dayKey(addDays(today, -i)));
  const points = Object.values(await store.readTracks(gid, uid, days)).flat().sort((a, b) => a.t - b.t);
  if (here && points.length && here.updatedAt > points.at(-1).t) points.push({ t: here.updatedAt, lat: here.lat, lng: here.lng });
  const found = nightSpots(points);
  if (Object.keys(found).length) await store.saveNights(gid, uid, found);
  remember(Boolean(found[dayKey(addDays(today, -1))]));
}
