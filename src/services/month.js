import { placeTab } from '../config.js';
import { regionAt } from '../native/regions.js';
import { knownAddress, lookUpAddress } from './address.js';
import { distanceM, pathLengthM, splitByGap } from './geo.js';
import { placeNear } from './insights.js';
import { addDays, dayKey } from './time.js';

const STEP = 10 * 60_000;
const NEAR = 120;
export const monthStart = (ms, n = 0) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
/** 지금 보여 줄 달: 새 달 5일까지는 지난달 */
export const monthToShow = (now) => monthStart(now, new Date(now).getDate() <= 5 ? -1 : 0);
/** 한 달이 정리되어 나온 때인지: 마지막 이틀과 새 달 5일까지 */
export const monthReady = (now) => new Date(now).getDate() <= 5 || new Date(addDays(now, 2)).getDate() <= 2;

/** 시간을 앞으로만 넘기며 그때의 자리를 알려 준다. 모르면 null */
const walker = (points) => {
  let i = 0;
  return (t) => {
    while (i < points.length - 1 && points[i + 1].t <= t) i++;
    const [p, next] = [points[i], points[i + 1]];
    if (!p || t < p.t || t - p.t > 14 * 3600_000) return null;
    return next && t - p.t > STEP && distanceM(p, next) > 3000 ? null : p;
  };
};
const thin = (points, most) => { const n = Math.ceil(points.length / most); return points.filter((_, i) => i % n === 0 || i === points.length - 1).map((p) => [Number(p.lat.toFixed(4)), Number(p.lng.toFixed(4))]); };

/**
 * 한 달을 한 장으로 (순수 함수). 집에서 함께 있던 시간은 빼고, 밖에서 함께한 것만 센다.
 * @param tracks { uid: 시간순 경로 }
 * @returns { km: {uid}, minutes, days, spots: [{ lat, lng, name?, min, who, days }], lines: {uid: [[lat,lng]…]} }
 */
export function monthFacts({ tracks, places, from, until }) {
  const ids = Object.keys(tracks).filter((id) => tracks[id].length);
  const parts = Object.fromEntries(ids.map((id) => [id, splitByGap(tracks[id])]));
  const km = Object.fromEntries(ids.map((id) => [id, Math.round(parts[id].reduce((n, s) => n + pathLengthM(s), 0) / 100) / 10]));
  const lines = Object.fromEntries(ids.map((id) => [id, parts[id].filter((s) => s.length > 1 && pathLengthM(s) > 200).map((s) => thin(s, Math.max(8, Math.ceil((500 * s.length) / tracks[id].length))))]));
  const at = ids.map((id) => walker(tracks[id]));
  let last = ids.map(() => null);
  const spots = [];
  for (let t = from; t < until; t += STEP) {
    const here = at.map((f) => f(t));
    const still = here.map((p, i) => p && last[i] && distanceM(p, last[i]) < 150 ? p : null);
    last = here;
    const used = new Set();
    for (let i = 0; i < ids.length; i++) {
      if (!still[i] || used.has(i)) continue;
      const group = [i];
      for (let j = i + 1; j < ids.length; j++) if (still[j] && !used.has(j) && distanceM(still[i], still[j]) <= NEAR) group.push(j);
      if (group.length < 2) continue;
      group.forEach((j) => used.add(j));
      const place = placeNear(places, still[i]);
      let s = spots.find((x) => (place ? x.place?.id === place.id : !x.place && distanceM(x, still[i]) < 250));
      if (!s) { s = { lat: still[i].lat, lng: still[i].lng, place, times: new Set(), night: 0, who: new Set(), days: new Set() }; spots.push(s); }
      s.times.add(t);
      if (new Date(t).getHours() < 5) s.night++;
      s.days.add(dayKey(t));
      group.forEach((j) => s.who.add(ids[j]));
    }
  }
  // 집으로 등록했거나, 여러 밤을 함께 잔 곳은 집으로 본다
  const out = spots.filter((s) => (s.place ? placeTab(s.place.kind) !== 'home' : true) && s.night < 150 && s.times.size >= 3);
  return {
    km, lines, minutes: new Set(out.flatMap((s) => [...s.times])).size * 10, days: new Set(out.flatMap((s) => [...s.days])).size,
    spots: out.sort((a, b) => b.times.size - a.times.size).slice(0, 12).map((s) => ({ lat: s.lat, lng: s.lng, name: s.place?.name || '', min: s.times.size * 10, who: [...s.who], days: s.days.size })),
  };
}

const memo = new Map();
const KEEP = 3 * 3600_000;
/** 그 달의 기록을 읽어 정리한다. 이번 달은 세 시간에 한 번만 다시 읽는다 */
export function readMonth(store, gid, uids, places, from, now = Date.now()) {
  const key = `${gid}:${from}:${uids.join()}`;
  const old = memo.get(key);
  if (old && now - old.at < KEEP) return old.value;
  const until = Math.min(monthStart(from, 1), now);
  const value = (async () => {
    const save = `kkiri.month.${gid}.${dayKey(from)}`;
    try { const was = JSON.parse(localStorage.getItem(save)); if (was && was.who === uids.join() && (was.until === until || now - was.until < KEEP)) return was.facts; } catch { /* 새로 읽는다 */ }
    const days = [];
    for (let d = from; d < until; d = addDays(d, 1)) days.push(dayKey(d));
    const tracks = Object.fromEntries(await Promise.all(uids.map(async (id) => {
      // 저장소가 한 번에 서른 날까지만 찾아 준다
      const got = await Promise.all([days.slice(0, 16), days.slice(16)].filter((l) => l.length).map((l) => store.readTracks(gid, id, l)));
      return [id, got.flatMap((x) => Object.values(x).flat()).sort((a, b) => a.t - b.t)];
    })));
    const facts = monthFacts({ tracks, places, from, until });
    // 이름 없는 곳은 주소로. 번지까지는 적지 않는다
    for (const s of facts.spots.filter((x) => !x.name).slice(0, 4)) {
      let a = knownAddress(s);
      if (a === undefined) a = await Promise.race([lookUpAddress(s).catch(() => ''), new Promise((r) => setTimeout(() => r(''), 5000))]);
      const r = regionAt(s.lat, s.lng);
      s.name = String(a || '').replace(/\s[\d-]+$/, '').split(' ').slice(-2).join(' ') || r?.city || r?.country || '이름 모르는 곳';
    }
    try { localStorage.setItem(save, JSON.stringify({ until, who: uids.join(), facts })); } catch { /* 다음에 또 읽는다 */ }
    return facts;
  })();
  memo.set(key, { at: now, value });
  value.catch(() => memo.delete(key));
  return value;
}
