// '찍어찍어!' 앱(linkcleaning/ai-emoji-maker)의 팩에서 끼리에 쓸 이모티콘 목록을 뽑는다
//   node scripts/stickers/list.mjs 찍어찍어폴더 > scripts/stickers/list.json
import { existsSync } from 'node:fs';
const root = process.argv[2];
const { PACKS, packSet } = await import(`${root}/src/lib/expressions.js`);
const names = { basic: '기본', love: '사랑', daily: '일상', office: '회사', pet: '재미', xmas: '겨울' };
const sets = [];
for (const style of ['3d', '2d']) for (const [pack, name] of Object.entries(names)) {
  const items = packSet(pack).map((x) => {
    // 그 팩 전용 그림이 있으면 그것, 없으면 공용
    const local = [`${style}/${pack}/${x.id}`, ...(['basic', 'love', 'office'].includes(pack) ? [`${style}/${x.id}`] : [])].find((p) => existsSync(`${root}/public/samples/${p}.webp`));
    return { id: (style === '3d' ? 'a' : 'b') + (pack === 'basic' ? '' : pack[0]) + x.id.replace(/[^a-z]/g, ''), say: x.text.replace(/[[\]|×]/g, '').trim(), from: local ? { file: `public/samples/${local}.webp` } : { api: `${style}/${pack}/${x.id}` } };
  });
  sets.push({ style, pack, name, items });
}
console.log(JSON.stringify(sets, null, 1));
