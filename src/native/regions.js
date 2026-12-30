/**
 * 좌표 → 도시·나라 이름. 인터넷 없이 폰 안에서 찾는다 (앱이 닫혀 있어도 돌아야 하고, 위치를 밖으로 보내지 않으려고).
 * 자료는 scripts/make_regions.py 가 만든 regions.data.js. 처음 쓸 때 한 번만 푼다.
 */
import { distanceM } from '../services/geo.js';
import { KOREA, TOWNS, WORLD } from './regions.data.js';

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
function unpackRing(text, k) {
  const ring = [];
  let i = 0;
  let x = 0;
  let y = 0;
  const num = () => {
    let n = 0;
    let shift = 1;
    for (;;) {
      const d = DIGITS.indexOf(text.charAt(i));
      i += 1;
      n += (d & 31) * shift;
      shift *= 32;
      if (d < 32) return n % 2 ? -(n + 1) / 2 : n / 2;
    }
  };
  while (i < text.length) {
    x += num();
    y += num();
    ring.push(x / k, y / k);
  }
  const box = [180, 90, -180, -90];
  for (let j = 0; j < ring.length; j += 2) {
    box[0] = Math.min(box[0], ring[j]);
    box[1] = Math.min(box[1], ring[j + 1]);
    box[2] = Math.max(box[2], ring[j]);
    box[3] = Math.max(box[3], ring[j + 1]);
  }
  return { ring, box };
}
let korea = null;
let world = null;
let towns = null;

function inside({ ring, box }, lat, lng) {
  if (lng < box[0] || lng > box[2] || lat < box[1] || lat > box[3]) return false;
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if ((ring[i + 1] > lat) !== (ring[j + 1] > lat) && lng < ((ring[j] - ring[i]) * (lat - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) odd = !odd;
  }
  return odd;
}

/** 해안선을 조금 다듬어 두었으므로, 어디에도 안 들면 둘레 여덟 곳을 더 본다 */
function findIn(list, lat, lng, pad) {
  const hit = list.find((a) => inside(a, lat, lng));
  if (hit) return hit;
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;
    const near = list.find((a) => inside(a, lat + (Math.floor(i / 3) - 1) * pad, lng + ((i % 3) - 1) * pad));
    if (near) return near;
  }
  return null;
}

/** 한 달 그림에 깔 땅 모양. 우리나라 안이면 시·군, 밖이면 나라 */
export function landIn([west, south, east, north]) {
  regionAt(36, 128); regionAt(0, 0);
  const hit = (l) => l.filter(({ box }) => box[0] < east && box[2] > west && box[1] < north && box[3] > south).map((r) => r.ring);
  const near = hit(korea);
  return near.length ? near : hit(world);
}
/** { country, code, city } 또는 바다 위처럼 모르는 곳이면 null */
export function regionAt(lat, lng) {
  if (lat > 33 && lat < 38.7 && lng > 124.5 && lng < 132) {
    if (!korea) korea = KOREA.split(';').map((r) => { const [name, text] = r.split(','); return { name, ...unpackRing(text, 1000) }; });
    const at = findIn(korea, lat, lng, 0.012);
    if (at) return { country: '한국', code: 'KR', city: at.name };
  }
  if (!world) world = WORLD.split(';').map((r) => { const [name, code, text] = r.split(','); return { name, code, ...unpackRing(text, 100) }; });
  const land = findIn(world, lat, lng, 0.07);
  if (!land) return null;
  if (!towns) towns = TOWNS.split(';').map((r) => { const [name, x, y] = r.split(','); return { name, lat: Number(y), lng: Number(x) }; });
  let best = null;
  towns.forEach((t) => {
    if (Math.abs(t.lat - lat) > 0.5 || Math.abs(t.lng - lng) > 1) return;
    const d = distanceM(t, { lat, lng });
    if (d < 40_000 && (!best || d < best.d)) best = { d, name: t.name };
  });
  return { country: land.name, code: land.code, city: best ? best.name : '' };
}

const CHECK_M = 2000; // 이만큼 움직였을 때만 다시 찾는다
const FAR_M = 50_000; // 같은 나라 안에서는 이만큼 떨어진 도시만 (서울↔인천 출퇴근은 소식이 아니다)
const SETTLE_MS = 3 * 60_000; // 지나가는 길이 아니라 내려서 머물 때
const label = (r, other) => (r.code === other.code ? r.city || r.country : r.city && r.code !== 'KR' ? `${r.country} ${r.city}` : r.code === 'KR' ? r.city : r.country);

/**
 * 다른 도시·나라에 도착했는지 (순수 함수).
 * @param prev 지난번 결과. 처음이면 지금 있는 곳만 기억한다
 * @returns { state, event: null | { from, to, code } }
 */
export function watchCity(prev, fix, moving, now) {
  const st = prev || {};
  if ((fix.accuracy || 0) > 3000) return { state: st, event: null };
  let { seen } = st;
  if (!seen || distanceM(seen, fix) > CHECK_M) {
    const at = regionAt(fix.lat, fix.lng);
    // 바다 위·비행 중에는 기다린다
    seen = { lat: fix.lat, lng: fix.lng, at, since: now };
    if (at && st.seen && st.seen.at && st.seen.at.code === at.code && st.seen.at.city === at.city) seen.since = st.seen.since;
  }
  const { at } = seen;
  if (!at) return { state: { ...st, seen }, event: null };
  const spot = { ...at, lat: seen.lat, lng: seen.lng };
  const base = st.base;
  if (!base) return { state: { seen, base: spot }, event: null };
  if (base.code === at.code && base.city === at.city) return { state: { seen, base: spot }, event: null };
  const far = base.code !== at.code || (at.city && distanceM(base, seen) >= FAR_M);
  if (!far || moving || now - seen.since < SETTLE_MS) return { state: { seen, base }, event: null };
  return { state: { seen, base: spot }, event: { from: label(base, at), to: label(at, base), code: at.code } };
}
