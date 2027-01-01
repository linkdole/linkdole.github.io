import { searchKorea } from './koreaSearch.js';

/**
 * 장소 이름·주소 검색. 국내는 브이월드(koreaSearch.js), 나머지는 OpenStreetMap Nominatim. 둘 다 무료.
 * 이용 규칙상 1초에 1번까지만 되므로 글자마다 검색하지 않고 [검색]을 눌렀을 때만 부른다.
 * 카카오 로컬 API 등으로 바꾸려면 이 함수만 교체하면 된다.
 */
let lastCall = 0;
/** 한글이면 국내 주소·건물부터 찾고, 없거나 안 되면 세계 지도에서 찾는다 */
export async function searchPlaces(query, near) {
  if (/[가-힣]/.test(query)) {
    const list = await searchKorea(query, near).catch(() => []);
    if (list.length) return list;
  }
  return searchWorld(query, near);
}

async function searchWorld(query, near) {
  const wait = 1100 - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '10', 'accept-language': 'ko' });
  if (near) {
    params.set('viewbox', [near.lng - 0.4, near.lat + 0.4, near.lng + 0.4, near.lat - 0.4].join(','));
  }
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!res.ok) throw new Error(`search ${res.status}`);
  return (await res.json()).map((r) => ({
    id: String(r.place_id),
    name: (r.name || r.display_name.split(',')[0]).split(';')[0].trim(),
    address: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}
