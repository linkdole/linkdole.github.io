import { VWORLD_KEY } from '../config.js';
import { distanceM } from './geo.js';

/**
 * 국내 주소(도로명·지번)와 아파트·빌라·가게 이름 찾기 (브이월드 검색, 무료).
 * 브이월드는 다른 누리집에서 바로 읽는 것을 허락하지 않고 스크립트로만 답한다.
 * 그 스크립트가 우리 앱 자료에 손대지 못하게 격리된 빈 창(sandbox iframe) 안에서 돌리고 답만 건네받는다.
 */
function ask(params) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.hidden = true;
    const url = `https://api.vworld.kr/req/search?${new URLSearchParams({ service: 'search', request: 'search', version: '2.0', crs: 'EPSG:4326', size: '8', page: '1', format: 'json', errorformat: 'json', key: VWORLD_KEY, callback: 'ok', ...params })}`;
    let timer = 0;
    const end = (fn, v) => { clearTimeout(timer); removeEventListener('message', hear); frame.remove(); fn(v); };
    const hear = (e) => {
      if (e.source !== frame.contentWindow) return;
      const status = e.data?.response?.status;
      if (status === 'OK') end(resolve, e.data.response.result?.items || []);
      else if (status === 'NOT_FOUND') end(resolve, []);
      else end(reject, new Error('vworld'));
    };
    addEventListener('message', hear);
    timer = setTimeout(() => end(reject, new Error('vworld timeout')), 8000);
    frame.srcdoc = `<script>function ok(d){parent.postMessage(JSON.parse(JSON.stringify(d)),'*')}</script><script src="${url.replace(/&/g, '&amp;')}" onerror="parent.postMessage(0,'*')"></script>`;
    document.body.append(frame);
  });
}

/** 브이월드 답 → 검색 결과 줄. 주소로 찾은 집은 이름을 비워 두어(title 만) 사람이 직접 적게 한다 */
export function toRow(item, near) {
  const { road = '', parcel = '', bldnm = '' } = item.address || {};
  const [lat, lng] = [Number(item.point?.y), Number(item.point?.x)];
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat) return null;
  const place = (item.title || '').replace(/<[^>]*>/g, '').trim();
  const title = place || bldnm || road || parcel;
  return {
    id: `v${title}${lat}${lng}`, title, name: place || bldnm, lat, lng,
    address: [road, parcel].filter((x) => x && x !== title).join(' · '),
    spot: road || parcel, // 같은 건물인지 견줄 때 쓴다
    d: near ? distanceM(near, { lat, lng }) : 0,
  };
}

/** 같은 건물이 동마다 여러 줄로 오는 것을 하나로. 주소로 찾은 것이 먼저, 그 안에서는 온 순서대로 */
export function merge(lists, near) {
  const out = [];
  for (const item of lists.flat()) {
    const r = toRow(item, near);
    if (!r) continue;
    const twin = out.find((x) => distanceM(x, r) < 120 && (x.title === r.title || (x.spot && x.spot === r.spot)));
    if (!twin) out.push(r);
    else if (!twin.name && r.name) Object.assign(twin, { name: r.name, title: r.name, address: r.address || twin.address });
  }
  return out.slice(0, 15);
}

const SIDO = /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/;

export async function searchKorea(query, near) {
  const kinds = [...(/\d/.test(query) ? [{ type: 'address', category: 'road' }, { type: 'address', category: 'parcel' }] : []), { type: 'place' }];
  const all = async (box) => {
    const got = await Promise.allSettled(kinds.map((k) => ask({ ...k, query, ...box })));
    if (got.every((g) => g.status === 'rejected')) throw new Error('vworld');
    return merge(got.map((g) => g.value || []), near);
  };
  // '중앙로 105'처럼 어느 고장에나 있는 주소는 가까운 곳부터. 시·도를 적었거나 가까이에 없으면 전국에서
  if (near && !SIDO.test(query)) {
    const list = await all({ bbox: [near.lng - 0.5, near.lat - 0.4, near.lng + 0.5, near.lat + 0.4].join(',') });
    if (list.length) return list;
  }
  return all({});
}
