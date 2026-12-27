// 웹에 올린 화면 파일의 목록을 만든다. 앱이 이것을 보고 바뀐 파일만 받아 간다.
// 쓰기: node scripts/live-manifest.mjs <올릴 폴더>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const NATIVE = 1; // 이 화면이 필요로 하는 네이티브 기능 번호 (Live.swift·Live.java 의 api)
const dir = process.argv[2];
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dir).map((p) => relative(dir, p)).filter((p) => p !== 'live.json').sort()
  .map((p) => `${createHash('sha256').update(readFileSync(join(dir, p))).digest('hex').slice(0, 32)} ${p}`);
const version = readFileSync(new URL('../src/config.js', import.meta.url), 'utf8').match(/APP_VERSION = .*?'v([\d.]+)'/)[1];
const js = files.map((f) => f.slice(33)).filter((p) => /^assets\/index-.*\.js$/.test(p));
if (!js.some((p) => readFileSync(join(dir, p), 'utf8').includes(`v${version}`))) throw new Error(`빌드한 화면이 v${version} 이 아니다`);
writeFileSync(join(dir, 'live.json'), JSON.stringify({ version, native: NATIVE, files }));
console.log(`live.json v${version}, 파일 ${files.length}개`);
