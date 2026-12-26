// 웹앱(../../onecut)을 그대로 가져와 스토어용 화면(www)을 만든다.
// 웹 파일은 고치지 않고, 앱에서만 쓰는 native.js를 끝에 얹는다.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const WEB = new URL('../../onecut/', import.meta.url), OUT = new URL('./www/', import.meta.url);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const d of ['fonts', 'icons', 'privacy.html']) cpSync(new URL(d, WEB), new URL(d, OUT), { recursive: true });
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('웹앱이 바뀌어 찾지 못함: ' + a); return s.replace(a, b); };
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

let html = readFileSync(new URL('index.html', WEB), 'utf8');
html = html.replace(/<link rel="manifest"[^>]*>\n/, '<link id="mf">\n').replace(/<meta (property="og:|name="twitter:|name="claude:)[^>]*>\n/g, '');
// '준비 중' 초대 칸은 완성될 때까지 앱에 넣지 않는다
html = html.replace(/    <div class="sec">\n      <h2>함께 보는 사람 \(준비 중\)<\/h2>[\s\S]*?<\/button>\n    <\/div>\n/, '');
if (html.includes('준비 중)</h2>')) throw Error('초대 칸이 남아 있음');
html = once(html, '정해 둔 시간을 오늘 화면에 문구로 보여 드려요. 알림이 울리지는 않아요.</p>', '정해 둔 시간에 알림으로 알려 드려요. 이미 사진을 남긴 날에는 울리지 않아요.</p>');
html = once(html, '앱을 지우거나 브라우저 기록을 삭제하면 함께 사라지니 가끔 백업해 주세요.</p>', '앱을 지우면 함께 사라지니 가끔 백업해 주세요.</p>');
html = once(html, '<p id="installTip" hidden></p>', '<p id="installTip" style="display:none"></p>');
// '폴라로이드'는 다른 회사의 상표라 앱 화면에서는 쓰지 않는다
html = html.replaceAll('폴라로이드 보기', '사진 보기').replace('"ポラロイド"', '"写真"').replace('폴라로이드 감성 사진', '사진').replaceAll('폴라로이드', '즉석사진');
if (/폴라로이드|ポラロイド/.test(html)) throw Error('상표 단어가 남아 있음');
html = html.replace(/if\('serviceWorker'in navigator.*\n/, '');
if (html.includes('serviceWorker')) throw Error('서비스 워커가 남아 있음');
html = html.replace(/const VERSION='v\d+'/, `const VERSION='${version}'`);
html = once(html, '</body>', '<script src="capacitor-core.js"></script>\n<script src="native.js"></script>\n</body>');
writeFileSync(new URL('index.html', OUT), html);

let pv = readFileSync(new URL('privacy.html', WEB), 'utf8');
pv = pv.replace('쓰고 있는 기기의 브라우저 안에만', '쓰고 있는 기기의 앱 안에만').replace('お使いの端末のブラウザの中だけに', 'お使いの端末のアプリの中だけに')
  .replace('앱이나 브라우저의 사이트 데이터를 지우면', '앱을 지우면').replace('アプリやブラウザのサイトデータを消すと', 'アプリを消すと')
  .replace(/<h2>접속 기록<\/h2><p>[^<]*<\/p>/, '<h2>알림</h2><p>촬영 시간 알림은 기기 안에서만 예약돼요. 인터넷으로 보내는 알림이 아니에요.</p>')
  .replace(/<h2>アクセス記録<\/h2><p>[^<]*<\/p>/, '<h2>通知</h2><p>撮影時間の通知は、端末の中だけで予約されます。インターネットを通した通知ではありません。</p>');
if (/GitHub|브라우저|ブラウザ/.test(pv)) throw Error('개인정보 안내에 웹 전용 문구가 남아 있음');
writeFileSync(new URL('privacy.html', OUT), pv);
cpSync(new URL('./native.js', import.meta.url), new URL('native.js', OUT));
cpSync(new URL('./node_modules/@capacitor/core/dist/capacitor.js', import.meta.url), new URL('capacitor-core.js', OUT));
console.log('www 준비 완료', version);
