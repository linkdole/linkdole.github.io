/**
 * '끼리' 전용 지도 색. OpenFreeMap(무료, 키 없음) 벡터 지도에 우리 색을 입힌다.
 * 색만 바꾸고 싶으면 PALETTE 만 고치면 된다.
 */
const PALETTE = {
  day: {
    land: '#F3EEE3', home: '#EDE6D8', water: '#B9DAD9', river: '#A9CFCE', park: '#D9E5C6', wood: '#CCDDBB', school: '#F1E0C8',
    building: '#E2D8C6', buildingEdge: '#D6CAB4', casing: '#E0D5C1', road: '#FFFFFF', major: '#FBDDBB', highway: '#F3BE8B', rail: '#CDBFA8',
    text: '#5B6A6B', strong: '#1D4347', halo: '#F8F4EB', waterText: '#4C8587',
  },
  night: {
    land: '#0F2D31', home: '#123439', water: '#071B1F', river: '#0A2327', park: '#15403A', wood: '#123A35', school: '#1C3D3F',
    building: '#1A4146', buildingEdge: '#24525777', casing: '#0C2529', road: '#275357', major: '#3C6F70', highway: '#B06A33', rail: '#2B5256',
    text: '#8FB0AF', strong: '#E9E2D2', halo: '#0B2529', waterText: '#4F8587',
  },
};
export const landColor = (mode) => PALETTE[mode].land;

const NAME = ['coalesce', ['get', 'name:ko'], ['get', 'name']];
const by = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
const isClass = (...c) => ['match', ['get', 'class'], c, true, false];

// 위성 사진 위에 얹는 색: 길은 옅게, 글씨는 밝게
const ON_PHOTO = { ...PALETTE.night, road: '#FFFFFF', major: '#FBDDBB', highway: '#F3BE8B', text: '#F4F1EA', strong: '#FFFFFF', halo: '#0B2529', waterText: '#CFE6E5' };
const PHOTO_ROADS = { small: 0.35, mid: 0.5, big: 0.6, highway: 0.65 };

export function mapStyle(mode, sat = false) {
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
  const style = {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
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
      line('path', isClass('path', 'track'), c.casing, by(14, 0.8, 18, 3), { minzoom: 14.5 }),
      line('small-case', small, c.casing, by(13, 1.5, 18, 20), { minzoom: 13 }),
      line('mid-case', mid, c.casing, by(10, 1.6, 18, 30)),
      line('big-case', big, c.casing, by(7, 1.6, 18, 38)),
      line('small', small, c.road, by(13, 0.7, 18, 16), { minzoom: 13 }),
      line('mid', mid, c.road, by(10, 0.9, 18, 25)),
      line('big', big, c.major, by(7, 1, 18, 32)),
      line('highway', isClass('motorway', 'trunk'), c.highway, by(7, 1, 18, 32)),
      line('rail', isClass('rail', 'transit'), c.rail, by(10, 0.6, 18, 3)),
      label('road-name', 'transportation_name', isClass('secondary', 'tertiary', 'primary', 'trunk', 'motorway'), by(13, 10, 18, 13), c.text, 'Noto Sans Regular', { minzoom: 14, layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-padding': 12 } }),
      label('alley-name', 'transportation_name', isClass('minor', 'service'), 10.5, c.text, 'Noto Sans Regular', { minzoom: 16.4, layout: { 'symbol-placement': 'line', 'symbol-spacing': 360, 'text-padding': 8 } }),
      label('water-name', 'water_name', ['has', 'name'], 13, c.waterText, 'Noto Sans Regular'),
      label('poi', 'poi', ['all', ['has', 'name'], ['<=', ['coalesce', ['get', 'rank'], 99], 12]], 11, c.text, 'Noto Sans Regular', { minzoom: 15.5, layout: { 'text-padding': 14 } }),
      label('peak', 'mountain_peak', ['has', 'name'], 12, c.text, 'Noto Sans Regular', { minzoom: 11 }),
      label('dong', 'place', isClass('suburb', 'quarter', 'neighbourhood', 'village', 'hamlet'), by(11, 11, 16, 16), c.strong, 'Noto Sans Bold', { minzoom: 11, layout: { 'text-padding': 10 } }),
      label('city', 'place', isClass('city', 'town', 'island'), by(6, 12, 13, 18), c.strong, 'Noto Sans Bold', { maxzoom: 14 }),
    ],
  };
  if (!sat) return style;
  // 면은 모두 빼고 길과 이름표만 남긴다
  const layers = style.layers
    .filter((l) => l.type === 'symbol' || l.id in PHOTO_ROADS)
    .map((l) => (l.type === 'symbol' ? l : { ...l, paint: { ...l.paint, 'line-opacity': PHOTO_ROADS[l.id], 'line-width': by(10, 0.8, 18, l.id === 'small' ? 3 : 5) } }));
  return { ...style, layers };
}
