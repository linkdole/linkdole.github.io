import { menuRule } from './services/menuIcon.js';
import { pinData } from './services/pins.js';
import { EXTRA, FAMOUS, modelOf, modelRule, spotZoom, STAYS } from './services/models.js';
import { goneFilter } from './services/gonePlaces.js';

/**
 * '끼리' 전용 지도 색. OpenFreeMap(무료, 키 없음) 벡터 지도에 우리 색을 입힌다.
 * 색만 바꾸고 싶으면 PALETTE 만 고치면 된다.
 */
const PALETTE = {
  day: {
    land: '#F3EEE3', home: '#EDE6D8', water: '#B9DAD9', river: '#A9CFCE', park: '#D9E5C6', wood: '#CCDDBB', school: '#F1E0C8',
    building: '#E2D8C6', buildingEdge: '#D6CAB4', casing: '#E0D5C1', road: '#FFFFFF', major: '#FBDDBB', highway: '#F3BE8B', rail: '#CDBFA8',
    text: '#656066', border: '#A89A80', state: '#8A6A3C', strong: '#372a3a', halo: '#F8F4EB', waterText: '#4C8587',
  },
  night: {
    land: '#241927', home: '#2a1e2d', water: '#071B1F', river: '#0A2327', park: '#302233', wood: '#2b1e2e', school: '#322734',
    building: '#352739', buildingEdge: '#44334877', casing: '#1e1520', road: '#453549', major: '#5c4c60', highway: '#B06A33', rail: '#463849',
    text: '#a399a6', border: '#776a7a', state: '#D9B98C', strong: '#E9E2D2', halo: '#1e1420', waterText: '#4F8587',
  },
};
export const landColor = (mode) => PALETTE[mode].land;

const NAME = ['coalesce', ['get', 'name:ko'], ['get', 'name']];
/** 멀리서는 짧은 이름으로: 서울특별시 → 서울, 부산광역시 → 부산, 신의주시 → 신의주 */
const tail = (n) => ['slice', NAME, ['max', 0, ['-', ['length', NAME], n]]];
const cut = (n) => ['slice', NAME, 0, ['max', 0, ['-', ['length', NAME], n]]];
const SHORT = ['case', ['==', NAME, '조선민주주의인민공화국'], '북한',
  ['==', NAME, '제주특별자치도'], '제주도', ['==', NAME, '강원특별자치도'], '강원도', ['==', NAME, '전북특별자치도'], '전라북도', ['==', NAME, '세종특별자치시'], '세종',
  ['match', tail(3), ['특별시', '광역시'], true, false], cut(3),
  ['all', ['==', tail(1), '시'], ['>=', ['length', NAME], 3]], cut(1),
  NAME];
const by = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
/** 전국 명소(public/landmarks.json). 가까이 가기 전에는 바탕 지도에 관광지가 없어서 따로 갖고 있는다 */
let spots = { type: 'FeatureCollection', features: [] };
export async function loadSpots() {
  if (!spots.features.length) {
    const rows = await (await fetch('./landmarks.json')).json();
    spots = { type: 'FeatureCollection', features: [...EXTRA, ...rows].map(([name, x, y, kind, z]) => {
      const m = modelOf(name, kind);
      return { type: 'Feature', geometry: { type: 'Point', coordinates: [x, y] }, properties: { name, kind, z: spotZoom(name, z), ...(m && { m: `m3-${m}`, stay: STAYS.has(m), top: Boolean(FAMOUS[name]) }) } };
    }) };
  }
  return spots;
}

/** 지금 보이는 도로 표지판들. 지도를 새로 깔아도 남아 있게 여기 둔다 */
const NO_SIGNS = { type: 'FeatureCollection', features: [] };
let signs = NO_SIGNS;
export const holdSigns = (data) => { signs = data || NO_SIGNS; return signs; };
export const SIGN_LAYERS = ['sign-oneway', 'sign-road', 'sign-toilet'];

// 바탕 지도의 장소 갈래 → 그림(src/mapIcons.data.js)
const KIND = {
  attraction: 'sight', monument: 'sight', information: 'sight', castle: 'old', museum: 'museum', art_gallery: 'museum', theme_park: 'fun', zoo: 'fun', aquarium: 'fun', water_park: 'fun', cinema: 'show', theatre: 'show', music: 'show',
  park: 'park', garden: 'park', golf: 'sport', stadium: 'sport', sports_centre: 'sport', swimming: 'sport', swimming_pool: 'sport', school: 'school', college: 'school', university: 'school', library: 'book', hospital: 'hospital',
  doctors: 'clinic', dentist: 'clinic', veterinary: 'clinic', pharmacy: 'pill', town_hall: 'gov', office: 'gov', police: 'police', fire_station: 'fire', post: 'post', bank: 'bank', railway: 'rail', bus: 'bus', ferry_terminal: 'ship',
  fuel: 'fuel', parking: 'parking', lodging: 'bed', campsite: 'bed', grocery: 'cart', shop: 'shop', clothing_store: 'shop', restaurant: 'food', fast_food: 'food', bar: 'food', beer: 'food', cafe: 'cafe', ice_cream: 'cafe', bakery: 'bread', place_of_worship: 'church',
};
const NEAR = ['attraction', 'castle', 'museum', 'theme_park', 'zoo', 'aquarium', 'water_park', 'park', 'golf', 'stadium', 'school', 'college', 'university', 'hospital', 'town_hall', 'railway', 'ferry_terminal'];
const CLOSER = [...NEAR, 'grocery', 'lodging', 'library', 'police', 'fire_station', 'post', 'cinema', 'theatre', 'art_gallery', 'place_of_worship', 'sports_centre', 'garden', 'campsite', 'monument', 'fuel', 'bank', 'cafe', 'bakery'];
export const kindOf = (c) => KIND[c] || 'shop';
const has = (t) => ['in', t, NAME];

const isClass = (...c) => ['match', ['get', 'class'], c, true, false];

// 위성 사진 위에 얹는 색: 길은 옅게, 글씨는 밝게
const ON_PHOTO = { ...PALETTE.night, road: '#FFFFFF', major: '#FBDDBB', highway: '#F3BE8B', text: '#F4F1EA', border: '#FFFFFF', state: '#FBDDBB', strong: '#FFFFFF', halo: '#1e1420', waterText: '#CFE6E5' };
const SEA = '#21495F';
const PHOTO_ROADS = { small: 0.35, mid: 0.5, big: 0.6, highway: 0.65 };

export function mapStyle(mode, sat = false, gone = [], pins = []) {
  const c = sat ? ON_PHOTO : PALETTE[mode];
  const src = (layer) => ({ source: 'omt', 'source-layer': layer });
  const fill = (id, layer, color, filter, extra = {}) => ({ id, type: 'fill', ...src(layer), ...(filter && { filter }), paint: { 'fill-color': color, ...extra } });
  const line = (id, filter, color, width, extra = {}) => ({
    id, type: 'line', ...src('transportation'), filter, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width }, ...extra,
  });
  const small = isClass('minor', 'service');
  const mid = isClass('secondary', 'tertiary');
  const big = isClass('primary', 'trunk', 'motorway');
  const label = (id, layer, filter, size, color, font, extra = {}) => ({
    id, type: 'symbol', ...src(layer), filter, ...extra,
    layout: { 'text-field': NAME, 'text-font': [font], 'text-size': size, 'text-max-width': 7, ...extra.layout },
    paint: { 'text-color': color, 'text-halo-color': c.halo, 'text-halo-width': 1.6 },
  });
  const named = ['has', 'name'];
  // 동네 의원·편의점은 바짝 다가갔을 때만
  const small3 = ['any', ['all', isClass('hospital'), ['any', has('의원'), has('내과'), has('외과'), has('이비인후'), has('산부인'), has('비뇨'), has('소아'), has('안과'), has('치과'), has('클리닉'), has('관리실'), has('활력원')]],
    ['match', ['get', 'subclass'], ['convenience', 'bus_stop', 'guest_house'], true, false]];
  // '(가게) ((Shop))' 처럼 괄호로 싸인 이름과 뒤에 붙은 영어 풀이를 뗀다
  const CLEAN = ['let', 'n', NAME, ['case',
    ['==', ['index-of', '(', ['var', 'n']], 0], ['slice', ['var', 'n'], 1, ['max', 1, ['index-of', ')', ['var', 'n']]]],
    ['>', ['index-of', '(', ['var', 'n']], 1], ['slice', ['var', 'n'], 0, ['index-of', '(', ['var', 'n']]],
    ['var', 'n']]];
  const kind = menuRule(NAME, Object.keys(KIND).filter((k) => ['food', 'cafe', 'bread', 'shop', 'cart'].includes(KIND[k])), ['match', ['get', 'class'], ...Object.entries(KIND).flatMap(([k, v]) => [k, `poi-${v}`]), 'poi-shop']);
  /** 그림 + 이름. 이름은 자리가 있는 쪽(오른쪽·왼쪽·아래)에 붙는다 */
  const place = (id, layer, filter, extra = {}) => ({
    id, type: 'symbol', source: 'omt', ...(layer && { 'source-layer': layer }), filter, ...extra,
    layout: {
      'icon-image': kind, 'icon-size': 0.92, 'text-field': CLEAN, 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-max-width': 8, 'text-line-height': 1.1,
      'text-variable-anchor': ['left', 'right', 'top'], 'text-radial-offset': 1.15, 'text-justify': 'auto', 'text-optional': false, 'icon-padding': 3, 'text-padding': 3,
      'symbol-sort-key': ['coalesce', ['get', 'z'], ['get', 'rank'], 50], ...extra.layout,
    },
    paint: { 'text-color': c.strong, 'text-halo-color': c.halo, 'text-halo-width': 1.7 },
  });
  const far = { source: 'spots', layout: { ...place('x', null, true).layout, 'icon-image': ['concat', 'poi-', ['get', 'kind']] } };
  // 입체 모형: 이름은 아래에 적고, 가까이 갈수록 커진다. 종교 시설과 가게는 작게
  const size = (...at) => ['interpolate', ['linear'], ['zoom'], ...at];
  const drop = (y) => ['literal', [0, y]];
  const tall = (image, small) => ({
    ...place('x', null, true).layout, 'icon-image': image, 'icon-size': small ? 0.74 : size(6, 0.6, 10, 0.74, 14, 0.92, 17, 1.08), 'icon-padding': 2,
    'text-variable-anchor': undefined, 'text-radial-offset': undefined, 'text-justify': 'center', 'text-anchor': 'top', 'text-offset': small ? [0, 1.8] : size(6, drop(1.45), 10, drop(1.8), 14, drop(2.25), 17, drop(2.65)), 'text-optional': true,
  });
  const clean = (l) => ({ ...l, layout: Object.fromEntries(Object.entries(l.layout).filter(([, v]) => v !== undefined)) });
  const famous = ['match', NAME, [...Object.keys(FAMOUS), '첨성대', '하회마을', '전주한옥마을', '수원화성'], true, false];
  /** 한 갈래를 납작한 그림과 모형 둘로 나눈다. 명소 목록에서 이미 세운 곳은 뺀다 */
  const pair = (l, shops) => {
    const model = modelRule(NAME, kind, shops);
    const minor = ['match', model, ['church', 'cathedral', 'temple', 'store', 'wear', 'burger', 'ice', 'bread', 'cafe'], true, false];
    return [
      { ...l, filter: ['all', l.filter, ['!', famous], ['==', model, '']] },
      clean({ ...l, id: `${l.id}-small`, minzoom: Math.max(l.minzoom, 15.3), filter: ['all', l.filter, ['!', famous], minor], layout: tall(['concat', 'm3-', model], true) }),
      clean({ ...l, id: `${l.id}-tall`, filter: ['all', l.filter, ['!', famous], ['!=', model, ''], ['!', minor]], layout: tall(['concat', 'm3-', model]) }),
    ].filter((x) => !x.maxzoom || x.minzoom < x.maxzoom);
  };
  const refText = ['case', ['in', ';', ['get', 'ref']], ['slice', ['get', 'ref'], 0, ['index-of', ';', ['get', 'ref']]], ['get', 'ref']];
  const refLen = ['length', refText];
  const ref = (id, filter, color) => ({
    id, type: 'symbol', ...src('transportation_name'), minzoom: 9, filter: ['all', ['has', 'ref'], isClass('motorway', 'trunk', 'primary', 'secondary'), filter],
    layout: { 'symbol-placement': 'line', 'symbol-spacing': 340, 'icon-image': id, 'icon-text-fit': 'both', 'text-field': refText, 'text-font': ['Noto Sans Bold'], 'text-size': 10.5, 'text-rotation-alignment': 'viewport', 'icon-rotation-alignment': 'viewport', 'icon-padding': 6 },
    paint: { 'text-color': color },
  });
  const style = {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' }, spots: { type: 'geojson', data: spots }, pins: { type: 'geojson', data: pinData(pins) }, signs: { type: 'geojson', data: signs } },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': c.land } },
      fill('home', 'landuse', c.home, isClass('residential', 'commercial', 'retail')),
      fill('school', 'landuse', c.school, isClass('school', 'university', 'college', 'kindergarten', 'hospital')),
      fill('grass', 'landcover', c.park, isClass('grass', 'farmland', 'wetland'), { 'fill-opacity': 0.55 }),
      fill('wood', 'landcover', c.wood, isClass('wood'), { 'fill-opacity': 0.75 }),
      fill('park', 'park', c.park, null, { 'fill-opacity': 0.6 }),
      fill('pitch', 'landuse', c.park, isClass('pitch', 'stadium', 'playground')),
      { id: 'river', type: 'line', ...src('waterway'), paint: { 'line-color': c.river, 'line-width': by(11, 0.6, 16, 5) } },
      fill('water', 'water', c.water),
      { ...fill('building', 'building', c.building, null, { 'fill-outline-color': c.buildingEdge, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 1] }), minzoom: 14 },
      // 나라와 도의 경계
      { id: 'border-do', type: 'line', ...src('boundary'), minzoom: 4, filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': c.border, 'line-width': 1, 'line-dasharray': [3, 2], 'line-opacity': 0.75 } },
      { id: 'border', type: 'line', ...src('boundary'), filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': c.border, 'line-width': by(3, 1.2, 10, 2.6) } },
      line('path', isClass('path', 'track'), c.casing, by(14, 0.8, 18, 3), { minzoom: 14.5 }),
      line('small-case', small, c.casing, by(13, 1.5, 18, 20), { minzoom: 13 }),
      line('mid-case', mid, c.casing, by(10, 1.6, 18, 30)),
      line('big-case', big, c.casing, by(7, 1.6, 18, 38)),
      line('small', small, c.road, by(13, 0.7, 18, 16), { minzoom: 13 }),
      line('mid', mid, c.road, by(10, 0.9, 18, 25)),
      line('big', big, c.major, by(7, 1, 18, 32)),
      line('highway', isClass('motorway', 'trunk'), c.highway, by(7, 1, 18, 32)),
      line('rail', isClass('rail', 'transit'), c.rail, by(10, 0.6, 18, 3)),
      label('road-name', 'transportation_name', isClass('secondary', 'tertiary', 'primary', 'trunk', 'motorway'), by(12, 10, 18, 13.5), c.text, 'Noto Sans Regular', { minzoom: 12.3, layout: { 'symbol-placement': 'line', 'symbol-spacing': 360, 'text-padding': 8 } }),
      label('alley-name', 'transportation_name', isClass('minor', 'service'), 10.5, c.text, 'Noto Sans Regular', { minzoom: 15.4, layout: { 'symbol-placement': 'line', 'symbol-spacing': 360, 'text-padding': 8 } }),
      // 번지
      label('number', 'housenumber', ['has', 'housenumber'], 9.5, c.text, 'Noto Sans Regular', { minzoom: 17, layout: { 'text-field': ['get', 'housenumber'] } }),
      label('water-name', 'water_name', ['has', 'name'], 13, c.waterText, 'Noto Sans Regular'),
      // 표지판. 가게 이름보다 뒤에 자리를 잡아 이름을 밀어내지 않는다
      { id: 'sign-oneway', type: 'symbol', ...src('transportation'), minzoom: 15.2, filter: ['all', ['in', ['get', 'oneway'], ['literal', [1, -1]]], isClass('minor', 'service', 'tertiary'), ['!=', ['get', 'ramp'], 1]],
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 190, 'icon-image': 'sign-oneway', 'icon-size': 0.72, 'icon-rotate': ['case', ['==', ['get', 'oneway'], -1], 180, 0], 'icon-rotation-alignment': 'map', 'icon-keep-upright': false, 'icon-padding': 4 } },
      { id: 'sign-toilet', type: 'symbol', ...src('poi'), minzoom: 14.8, filter: isClass('toilets'), layout: { 'icon-image': 'sign-toilet', 'icon-size': 0.88, 'icon-padding': 2 } },
      { id: 'sign-road', type: 'symbol', source: 'signs', minzoom: 14.8, layout: { 'icon-image': ['get', 'icon'], 'icon-size': 0.98, 'icon-padding': 1, 'symbol-sort-key': ['get', 'order'] } },
      ...pair(place('poi-3', 'poi', ['all', named, isClass(...Object.keys(KIND)), ['!', isClass('monument', 'information')]], { minzoom: 16 }), true),
      ...pair(place('poi-2', 'poi', ['all', named, isClass(...CLOSER), ['!', small3]], { minzoom: 14.7, maxzoom: 16 })),
      ...pair(place('poi-1', 'poi', ['all', named, isClass(...NEAR), ['!', small3]], { minzoom: 13.95, maxzoom: 14.7 })),
      place('peak', 'mountain_peak', ['all', named, ['!', has('동산')]], { minzoom: 10.8, layout: { 'icon-image': 'poi-peak', 'icon-size': 0.72, 'text-size': 11 } }),
      // 관광지 이름은 멀리서도 보인다. 폭포·해변은 바탕 지도에 없어 끝까지 남긴다
      { ...place('spots-far', null, ['all', ['!', ['has', 'm']], ['>=', ['zoom'], ['get', 'z']]], { maxzoom: 13.95 }), ...far },
      { ...place('spots-near', null, ['all', ['!', ['has', 'm']], ['match', ['get', 'kind'], ['fall', 'beach'], true, false]], { minzoom: 13.95 }), ...far },
      clean({ ...place('spots-tall', null, ['all', ['has', 'm'], ['>=', ['zoom'], ['get', 'z']], ['!', ['get', 'top']], ['any', ['>', ['get', 'z'], 7], ['>=', ['zoom'], 11]]], { maxzoom: 13.95 }), source: 'spots', layout: tall(['get', 'm']) }),
      clean({ ...place('spots-stay', null, ['all', ['==', ['get', 'stay'], true], ['!', ['get', 'top']]], { minzoom: 13.95 }), source: 'spots', layout: tall(['get', 'm']) }),
      ref('ref-local', ['>=', refLen, 3], '#4A3806'),
      ref('ref-nation', ['<', refLen, 3], '#FFFFFF'),
      label('dong', 'place', isClass('suburb', 'quarter', 'neighbourhood', 'village', 'hamlet'), by(11, 11, 16, 16), c.strong, 'Noto Sans Bold', { minzoom: 11, layout: { 'text-padding': 10 } }),
      label('city', 'place', isClass('city', 'town', 'island'), by(5, 11.5, 13, 18), c.strong, 'Noto Sans Bold', { maxzoom: 14, layout: { 'text-field': SHORT, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 20] } }),
      label('state', 'place', ['all', isClass('state', 'province'), ['!', ['in', '시', ['slice', NAME, -1]]]], by(5, 12, 9, 17), c.state, 'Noto Sans Bold', { minzoom: 4.8, maxzoom: 10, layout: { 'text-field': SHORT, 'text-padding': 6 } }),
      // 멀리서 볼 때 유명한 곳은 동네 이름보다 먼저 선다
      clean({ ...place('spots-star', null, ['all', ['has', 'm'], ['>=', ['zoom'], ['get', 'z']], ['any', ['get', 'top'], ['all', ['<=', ['get', 'z'], 7], ['<', ['zoom'], 11]]]]), source: 'spots', layout: tall(['get', 'm']) }),
      // 큰 도시는 도 이름보다 먼저 자리를 잡는다
      label('metro', 'place', ['all', isClass('city'), ['match', tail(3), ['특별시', '광역시'], true, false]], by(5, 12.5, 13, 19), c.strong, 'Noto Sans Bold', { minzoom: 4.8, maxzoom: 14, layout: { 'text-field': SHORT, 'text-padding': 1 } }),
      label('country', 'place', isClass('country'), by(2, 12, 6, 20), c.strong, 'Noto Sans Bold', { maxzoom: 5.2, layout: { 'text-field': SHORT } }),
    ],
  };
  // 가족이 '없어진 곳'이라고 한 곳은 그리지 않는다
  if (gone.length) for (const l of style.layers) if (/^(poi|spots|peak)/.test(l.id)) l.filter = ['all', l.filter, ...goneFilter(gone, NAME)];
  // 가족이 표시한 가게: 다른 가게와 같은 크기지만, 겹쳐도 숨지 않는다
  const mine = place('spots-pins', null, true, { minzoom: 12 });
  style.layers.push({ ...mine, source: 'pins', layout: { ...mine.layout, 'icon-image': ['concat', 'poi-', ['get', 'kind']], 'icon-allow-overlap': true, 'text-optional': true, 'symbol-sort-key': 0 } });
  if (!sat) return style;
  // 면은 모두 빼고 길과 이름표만 남긴다
  const layers = style.layers
    .filter((l) => l.type === 'symbol' || l.id.startsWith('border') || l.id in PHOTO_ROADS)
    .map((l) => (l.type === 'symbol' || l.id.startsWith('border') ? l : { ...l, paint: { ...l.paint, 'line-opacity': PHOTO_ROADS[l.id], 'line-width': by(10, 0.8, 18, l.id === 'small' ? 3 : 5) } }));
  // 국내 사진은 먼바다가 비어 있어 네모난 조각이 드러난다. 바다를 한 가지 색으로 덮고, 바싹 다가가면 사진이 비치게 한다
  const sea = { ...src('water'), minzoom: 6.5, filter: isClass('ocean') };
  const fade = ['interpolate', ['linear'], ['zoom'], 6.5, 0, 7.5, 1, 14.5, 1, 17, 0.55];
  const cover = [
    { id: 'sea-edge', type: 'line', ...sea, paint: { 'line-color': SEA, 'line-width': 5, 'line-blur': 5, 'line-opacity': fade } },
    { id: 'sea', type: 'fill', ...sea, paint: { 'fill-color': SEA, 'fill-opacity': fade, 'fill-antialias': false } },
  ];
  return { ...style, layers: [...cover, ...layers] };
}
