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

export function lookUpAddress(p) {
  const k = keyOf(p);
  if (memo[k] !== undefined) return Promise.resolve(memo[k]);
  const job = line.then(async () => {
    if (memo[k] !== undefined) return memo[k];
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${new URLSearchParams({ lat: p.lat.toFixed(5), lon: p.lng.toFixed(5), format: 'jsonv2', zoom: '18', 'accept-language': 'ko' })}`);
    if (!res.ok) throw new Error(`address ${res.status}`);
    memo[k] = shortAddress((await res.json()).address);
    const keys = Object.keys(memo);
    if (keys.length > 300) keys.slice(0, 100).forEach((x) => delete memo[x]);
    try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch { /* 기억하지 못해도 된다 */ }
    return memo[k];
  });
  line = job.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1100)));
  return job;
}
