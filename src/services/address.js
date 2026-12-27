/**
 * 좌표 → 읽을 수 있는 주소 (OpenStreetMap Nominatim, 무료).
 * 가족 상세나 이력을 열었을 때만, 1초에 한 번씩, 같은 자리는 다시 묻지 않는다. 이름이나 그룹 정보는 보내지 않는다.
 */
const KEY = 'kkiri.addr';
let memo;
try { memo = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { memo = {}; }
const keyOf = (p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
let line = Promise.resolve();

export function shortAddress(a = {}) {
  const city = a.city || a.town || a.county || a.province || a.state || '';
  const area = a.borough || a.city_district || '';
  const dong = a.suburb || a.quarter || a.neighbourhood || a.village || '';
  const road = a.road ? `${a.road}${a.house_number ? ` ${a.house_number}` : ''}` : '';
  return [...new Set([city, area, road ? '' : dong, road].filter(Boolean))].slice(-3).join(' ');
}

export const knownAddress = (p) => (p ? memo[keyOf(p)] : undefined);

/** 1초에 한 번만 묻도록 한 줄로 세운다 */
export function askMap(what, params) {
  const job = line.then(async () => {
    const res = await fetch(`https://nominatim.openstreetmap.org/${what}?${new URLSearchParams({ format: 'jsonv2', 'accept-language': 'ko', ...params })}`);
    if (!res.ok) throw new Error(`${what} ${res.status}`);
    return res.json();
  });
  line = job.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1100)));
  return job;
}

export async function lookUpAddress(p) {
  const k = keyOf(p);
  if (memo[k] !== undefined) return memo[k];
  const text = shortAddress((await askMap('reverse', { lat: p.lat.toFixed(5), lon: p.lng.toFixed(5), zoom: '18' })).address);
  memo[k] = text;
  const keys = Object.keys(memo);
  if (keys.length > 300) keys.slice(0, 100).forEach((x) => delete memo[x]);
  try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch { /* 기억하지 못해도 된다 */ }
  return text;
}
