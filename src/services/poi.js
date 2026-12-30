import { distanceM } from './geo.js';
import { askMap, shortAddress } from './address.js';
import { menuIcon } from './menuIcon.js';
import { cleanName } from './names.js';
import { kindFromName } from '../config.js';

/** 지도 그림 갈래 → 부르는 이름, 내 장소로 저장할 때의 종류 */
export const POI_KIND = {
  sight: ['관광지'], old: ['유적지'], museum: ['박물관·미술관'], fun: ['놀거리'], show: ['공연·영화', 'movie'], park: ['공원', 'park'], sport: ['운동 시설', 'sport'], school: ['학교', 'school'], book: ['도서관', 'library'], hospital: ['병원', 'hospital'],
  clinic: ['의원', 'hospital'], pill: ['약국', 'hospital'], gov: ['관공서'], police: ['경찰서', 'police'], fire: ['소방서'], post: ['우체국'], bank: ['은행'], rail: ['역', 'station'], bus: ['버스', 'stop'], ship: ['선착장', 'port'], air: ['공항', 'airport'], fuel: ['주유소', 'fuel'], parking: ['주차장'],
  bed: ['숙소', 'hotel'], cart: ['마트·편의점', 'mart'], shop: ['가게', 'mart'], food: ['음식점', 'food'], cafe: ['카페', 'cafe'], burger: ['햄버거', 'food'], chicken: ['치킨', 'food'], pizza: ['피자', 'food'], ice: ['아이스크림', 'cafe'], donut: ['도넛', 'cafe'], bread: ['빵집', 'cafe'], church: ['종교 시설', 'church'], beach: ['해변', 'beach'], fall: ['폭포'], peak: ['산·오름', 'peak'],
};

/** 지도 그림을 장소로 저장할 때의 종류. 종교 시설은 이름으로 절을 가려낸다 */
export const poiPlaceKind = (p) => (p.kind === 'church' && /[가-힣](사|암|선원|사찰)$/.test(p.name) ? 'temple' : POI_KIND[p.kind]?.[1] || kindFromName(p.name) || 'etc');

/** 누른 자리에 있는 장소 그림. 손가락은 굵으므로 조금 넉넉히 찾고, 그중 가장 가까운 것을 고른다 */
export function poiAt(gl, latlng, kindOf) {
  try {
    const q = gl.project([latlng.lng, latlng.lat]);
    const hits = gl.queryRenderedFeatures([[q.x - 10, q.y - 10], [q.x + 10, q.y + 10]]).filter((f) => /^(poi|spots|peak)/.test(f.layer.id) && f.geometry.type === 'Point');
    let best = null;
    for (const f of hits) {
      const [lng, lat] = f.geometry.coordinates;
      const p = gl.project([lng, lat]);
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      const raw = f.properties['name:ko'] || f.properties.name;
      const name = cleanName(raw);
      if (name && !(best?.d <= d)) best = { d, name, raw, lat, lng, kind: f.properties.kind || (f.layer.id === 'peak' ? 'peak' : menuIcon(name, kindOf(f.properties.class))), pin: f.properties.pin, osm: f.source === 'omt' ? f.id : null };
    }
    return best;
  } catch { return null; } // 기본 그림 지도에는 이름 정보가 없다
}

const DAY = { Mo: '월', Tu: '화', We: '수', Th: '목', Fr: '금', Sa: '토', Su: '일', PH: '공휴일' };
/** 'Mo-Fr 09:00-18:00; Su off' → '월-금 09:00-18:00, 일 휴무'. 알아볼 수 없는 것은 보여 주지 않는다 */
export function koHours(text) {
  if (!text) return '';
  if (text.trim() === '24/7') return '24시간';
  const t = text.replace(/\bMo-Su\b/g, '매일').replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => DAY[d]).replace(/\b(off|closed)\b/g, '휴무').replace(/\s*;\s*/g, ', ').trim();
  return /[A-Za-z"[\]]/.test(t) || t.length > 60 ? '' : t;
}
export function koPhone(text) {
  const t = String(text || '').split(/[;,]/)[0].trim().replace(/^\+?82[-\s]?\(?0?\)?/, '0').replace(/\s+/g, '-');
  return /^\+?[\d-]{7,17}$/.test(t) ? t : '';
}

const facts = (r) => {
  const x = r.extratags || {};
  const web = x.website || x['contact:website'] || x.url || '';
  return { address: shortAddress(r.address), tel: koPhone(x.phone || x['contact:phone']), hours: koHours(x.opening_hours), web: /^https?:\/\/[^\s]+$/.test(web) ? web : '' };
};
const memo = new Map();
/** 주소·전화·영업시간 (OpenStreetMap 에 적힌 만큼만). 누른 장소만, 1초에 한 번씩 묻는다 */
export function poiFacts(p) {
  const key = `${p.name}${p.lat.toFixed(4)}${p.lng.toFixed(4)}`;
  if (!memo.has(key)) {
    const near = (r, m) => distanceM(p, { lat: Number(r.lat), lng: Number(r.lon) }) < m;
    const job = (async () => {
      const type = { 1: 'N', 2: 'W', 3: 'R' }[p.osm % 10];
      if (type) {
        const r = (await askMap('lookup', { osm_ids: `${type}${Math.floor(p.osm / 10)}`, extratags: '1' }))[0];
        if (r && near(r, 300)) return facts(r);
      }
      const d = 0.01;
      const list = await askMap('search', { q: p.name, viewbox: [p.lng - d, p.lat + d, p.lng + d, p.lat - d].join(), bounded: '1', limit: '3', extratags: '1', addressdetails: '1' });
      const hit = list.find((r) => near(r, 700));
      if (hit) return facts(hit);
      // 그 장소를 찾지 못하면 옆 건물 주소일 수 있으므로 '근처'라고 적고, 전화·홈페이지는 쓰지 않는다
      const { address } = facts(await askMap('reverse', { lat: p.lat.toFixed(5), lon: p.lng.toFixed(5), zoom: '18' }));
      return { address: address && `${address} 근처` };
    })();
    memo.set(key, job);
    job.catch(() => memo.delete(key));
  }
  return memo.get(key);
}

const flat = (s) => String(s).replace(/\([^)]*\)/g, '').replace(/[\s·,.-]/g, '').toLowerCase();
/** 같은 곳인지: 이름이 같거나, 한쪽이 다른 쪽을 품고 있고 아주 가까울 때만 */
export function pickPage(pages, p, address = '') {
  const want = flat(p.name);
  const rows = pages.filter((x) => x.extract?.trim() && x.coordinates?.[0]).map((x) => ({ x, name: flat(x.title), d: distanceM(p, { lat: x.coordinates[0].lat, lng: x.coordinates[0].lon }) }));
  const same = rows.filter((r) => r.name === want && r.d < 8000).sort((a, b) => a.d - b.d)[0];
  const near = rows.filter((r) => Math.min(r.name.length, want.length) >= 3 && (r.name.includes(want) || want.includes(r.name)) && r.d < 400).sort((a, b) => a.d - b.d)[0];
  if (same || near) return (same || near).x;
  // 좌표가 안 적힌 글은 이름이 똑같고, 글에 같은 시·군이 나올 때만
  const towns = address.split(' ').filter((w) => /^.{2,}[시군구]$/.test(w));
  return pages.find((x) => !x.coordinates?.[0] && x.extract?.trim() && flat(x.title) === want && towns.some((w) => x.extract.slice(0, 200).includes(w))) || null;
}
/** 소개 글에서 앞의 두 문장쯤만 */
export function shortIntro(text) {
  const t = text.replace(/\s*\([^()]*\)/g, '').replace(/\s+/g, ' ').trim();
  let out = '';
  for (const s of t.match(/[^.]+(?:\.(?=\d)[^.]+)*\.?/g) || []) {
    if (out && (out + s).length > 150) break;
    out += s;
  }
  return out.trim();
}
const NO_STORY = ['burger', 'chicken', 'pizza', 'ice', 'donut', 'food', 'cafe', 'bread', 'cart', 'shop', 'fuel', 'parking', 'pill', 'clinic', 'bank', 'post', 'police', 'fire', 'bus'];
const stories = new Map();
/** 위키백과(CC BY-SA) 소개 글. 없으면 null */
export function poiStory(p) {
  if (NO_STORY.includes(p.kind)) return Promise.resolve(null);
  const key = `${p.name}${p.lat.toFixed(3)}${p.lng.toFixed(3)}`;
  if (!stories.has(key)) {
    const ask = async (extra, address) => {
      const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', prop: 'extracts|coordinates|info', inprop: 'url', exintro: '1', explaintext: '1', exlimit: '20', colimit: '20', ...extra });
      const r = await fetch(`https://ko.wikipedia.org/w/api.php?${q}`);
      if (!r.ok) throw new Error(`wiki ${r.status}`);
      return pickPage((await r.json()).query?.pages || [], p, address);
    };
    const job = (async () => {
      const { address } = await poiFacts(p).catch(() => ({}));
      const hit = (await ask({ titles: p.name }, address)) || (await ask({ generator: 'geosearch', ggscoord: `${p.lat}|${p.lng}`, ggsradius: '1000', ggslimit: '20' }));
      return hit && { text: shortIntro(hit.extract), url: hit.fullurl };
    })();
    stories.set(key, job);
    job.catch(() => stories.delete(key));
  }
  return stories.get(key);
}
