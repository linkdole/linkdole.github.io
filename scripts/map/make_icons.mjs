// 지도 위 장소 그림(lucide, ISC)을 필요한 것만 뽑아 src/mapIcons.data.js 로.  node scripts/map/make_icons.mjs
import { writeFileSync } from 'node:fs';
const USE = {
  sight: ['camera', '#8A5FD6'], museum: ['landmark', '#8A5FD6'], old: ['castle', '#96683A'], fun: ['ferris-wheel', '#D24F8B'], show: ['clapperboard', '#8A5FD6'],
  beach: ['tree-palm', '#2491BF'], fall: ['waves-horizontal', '#2491BF'], park: ['trees', '#3C9553'], peak: ['mountain', '#5B8747'], sport: ['trophy', '#3C9553'],
  school: ['graduation-cap', '#3A78CC'], book: ['book-open', '#3A78CC'], hospital: ['cross', '#DC4F45'], clinic: ['stethoscope', '#DC4F45'], pill: ['pill', '#DC4F45'],
  gov: ['building-complex', '#5B707C'], police: ['shield', '#5B707C'], fire: ['flame', '#DC4F45'], post: ['mail', '#5B707C'], bank: ['banknote', '#5B707C'],
  rail: ['train-front', '#2B68B0'], bus: ['bus', '#2B68B0'], ship: ['ship', '#2B68B0'], air: ['plane', '#2B68B0'], fuel: ['fuel', '#5B707C'], parking: ['circle-letter-p', '#3A78CC'],
  bed: ['bed-double', '#B9507F'], cart: ['shopping-cart', '#25907C'], shop: ['store', '#25907C'], food: ['utensils', '#DB742A'], cafe: ['coffee', '#A06836'], bread: ['croissant', '#A06836'], church: ['church', '#7F70A6'],
};
const out = {};
for (const [id, [icon, color]] of Object.entries(USE)) {
  const { __iconData } = await import(`../../node_modules/lucide-react/dist/esm/icons/${icon}.mjs`);
  out[id] = { color, node: __iconData.node.map(([t, { key, ...a }]) => [t, a]) };
}
writeFileSync(new URL('../../src/mapIcons.data.js', import.meta.url), `// scripts/map/make_icons.mjs 가 만든 파일. 그림: lucide (ISC)\nexport const MAP_ICONS = ${JSON.stringify(out).replace(/\},"/g, '},\n  "')};\n`);
console.log(Object.keys(out).length);
