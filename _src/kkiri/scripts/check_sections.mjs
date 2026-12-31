/** 구간단속 파일을 앱이 쓰는 길 찾기(sectionRoute.js)로 한 번 더 이어 보고, 서로 다르게 나온 것을 가려낸다. 쓰기: node scripts/check_sections.mjs <sections.txt> <kkiri-speed/v2 폴더> <나갈 파일> */
import fs from 'node:fs';
import { distanceM } from '../src/services/geo.js';
import { encode, readSections } from '../src/services/sectionMath.js';
import { findSection } from '../src/services/sectionRoute.js';
const [src, dir, out] = process.argv.slice(2);
const text = fs.readFileSync(src, 'utf8').split('\n');
const { list } = readSections(text.join('\n'));
const load = async (x, y) => { const f = `${dir}/${x}_${y}.txt`; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; };
const rows = [];
let same = 0;
for (const [i, s] of list.entries()) {
  const [a, b] = [s.pts[0], s.pts.at(-1)];
  const r = await findSection(a, b, load);
  const line = distanceM(a, b);
  if (r && Math.abs(r.len - s.len) < Math.max(60, s.len * 0.015)) { same++; rows.push(text[i]); }
  else if (r && r.roads.length === 1 && r.name === s.name && r.len / line < 1.05) { console.log('앱의 길로 바꿈', s.name, s.len, r.len); rows.push(`${s.limit},${r.len},${s.name},${r.roads.join('|')},${encode(r.pts)}`); }
  else if (s.len / line < 1.1) { console.log('조금 다르지만 둠', s.name, s.len, r?.len); rows.push(text[i]); }
  else { console.log('뺌', s.name, s.len, r?.len); for (const [k, p] of [[1, a], [2, b]]) rows.push(`-${k},${s.limit},${Math.round(p.lng * 1e5)},${Math.round(p.lat * 1e5)}`); }
}
rows.push(...text.slice(list.length));
fs.writeFileSync(out, rows.join('\n'));
console.log(`두 방법이 같음 ${same}/${list.length}, 남은 구간 ${rows.filter((l) => l[0] !== '-').length}`);
