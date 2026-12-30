/** 초대장 화면. 카톡에 붙여 넣으면 이 화면의 제목과 그림이 미리보기로 뜬다. 아무것도 저장하지 않는다 */
const WEB = 'https://linkdole.github.io/kkiri/';
const APK = 'https://linkdole.github.io/kkiri-app/';
const IPHONE = 'https://testflight.apple.com/join/PaTH6nYP'; // TestFlight 공개 주소 (50명까지)

// 앱의 src/index.css 에 있는 엽서와 같은 모양
const CARD = `.postcard { position: relative; border-radius: 10px; padding: 9px; box-shadow: 0 10px 24px rgb(48 34 56 / 0.22), 0 1px 2px rgb(48 34 56 / 0.25); background: repeating-linear-gradient(135deg, #6f4f7f 0 14px, #fbf6ea 14px 24px, #d9691f 24px 38px, #fbf6ea 38px 48px); } .postcard-in { position: relative; overflow: hidden; border-radius: 4px; background: #fbf6ea; padding: 20px 18px 14px; color: #352c3b; font-family: 'Nanum Pen Script', sans-serif; } .postcard-stamp { position: absolute; top: 14px; right: 14px; width: 92px; padding: 7px 7px 3px; rotate: 3deg; text-align: center; background: #fff; filter: drop-shadow(0 1px 2px rgb(48 34 56 / 0.35)); --hole: radial-gradient(circle 3px at 5px 5px, #0000 96%, #000) -5px -5px / 10px 10px, linear-gradient(#000 0 0) center / calc(100% - 10px) calc(100% - 10px) no-repeat; -webkit-mask: var(--hole); mask: var(--hole); } .postcard-stamp img { display: block; width: 100%; height: 66px; object-fit: contain; background: #eee7f1; } .postcard-stamp b { font: 700 10px/16px sans-serif; color: #6f4f7f; } .postcard-mark { position: absolute; top: 82px; right: 74px; display: grid; place-content: center; width: 70px; height: 70px; border-radius: 50%; border: 2px solid #b04e0f; outline: 1px solid #b04e0f; outline-offset: -7px; rotate: -16deg; opacity: 0.62; text-align: center; color: #b04e0f; font: 700 9px/13px sans-serif; } .postcard-mark b { font-size: 10px; } .postcard-to { max-width: calc(100% - 100px); font-size: 34px; line-height: 38px; } .postcard-text { margin-top: 14px; font-size: 27px; line-height: 34px; } .postcard-seats { display: flex; align-items: center; gap: 6px; margin-top: 14px; } .postcard-seat { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; border: 2.5px dashed #d9691f; color: #b04e0f; font-size: 20px; line-height: 1; } .postcard-from { margin-top: 2px; text-align: right; font-size: 25px; line-height: 30px; }`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function unpackNames(text) {
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const [group = '', from = '', to = ''] = new TextDecoder().decode(bytes).split('\n').map((s) => s.replace(/[\u0000-\u001f]/g, '').trim());
    return { group: group.slice(0, 20), from: from.slice(0, 12), to: to.slice(0, 12) };
  } catch {
    return { group: '', from: '', to: '' };
  }
}

export function invitePage(code, packed, ua = '') {
  const { group, from, to } = unpackNames(packed || '');
  const line = from && group ? `${from}님이 ‘${group}’에 초대합니다` : '끼리에 초대합니다';
  const title = `${to ? `${to}, ` : ''}${line}`;
  const q = `code=${code}${to ? `&to=${encodeURIComponent(to)}` : ''}`;
  const iphone = /iPhone|iPad/.test(ua);
  const android = /Android/.test(ua);
  // 카톡 안의 작은 브라우저에서는 설치와 위치가 안 되므로 폰의 기본 브라우저로 연다
  const out = (url) => (/KAKAOTALK/i.test(ua) ? `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}` : url);
  const app = android ? `intent://join?${q}#Intent;scheme=kkiri;package=kr.linkdole.kkiri;S.browser_fallback_url=${encodeURIComponent(APK)};end` : `kkiri://join?${q}`;
  const store = android ? APK : iphone ? IPHONE : '';
  const web = `${WEB}?${q}`;
  const go = (href, big, small, cls = '') => `<a class="go ${cls}" href="${esc(href)}"><b>${big}</b><span>${small}</span></a>`;
  const steps = store
    ? go(out(store), '1. 앱 설치하기', iphone ? 'TestFlight를 먼저 받고 끼리를 설치합니다. 깔려 있으면 건너뛰세요' : '이미 깔려 있으면 건너뛰세요', 'soft') + go(app, '2. 앱에서 들어가기', '설치한 뒤 이 화면으로 돌아와 누르세요') + `<a class="link" href="${esc(out(web))}">설치 없이 웹으로 보기<br>(화면이 꺼지면 내 위치가 멈춥니다)</a>`
    : go(out(web), '들어가기', '이름만 정하면 바로 지도가 열립니다') + (iphone ? `<a class="link" href="${esc(app)}">끼리 앱이 있으면 앱에서 들어가기</a>` : '');
  const d = new Date(Date.now() + 9 * 3600_000);
  const day = `${d.getUTCFullYear()}. ${d.getUTCMonth() + 1}. ${d.getUTCDate()}`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#4d385b">
<title>${esc(title)}</title><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="눌러서 들어오세요. 회원가입 없이 우리끼리 보는 지도입니다"><meta property="og:image" content="${WEB}invite.png?3"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<link rel="icon" href="${WEB}icon.png"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&display=swap"><style>${CARD}
*{box-sizing:border-box;margin:0}body{min-height:100dvh;background:#4d385b;color:#fff;font:17px/1.55 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;word-break:keep-all;display:grid;align-items:center;padding:calc(20px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))}
main{width:100%;max-width:420px;margin:auto;text-align:center}.postcard{text-align:left;animation:in .8s cubic-bezier(.2,1.2,.4,1) both}@keyframes in{from{transform:translateY(60px) rotate(-7deg) scale(.86);opacity:0}}@media(prefers-reduced-motion:reduce){.postcard{animation:none}}
.postcard-seat{width:auto;min-width:46px;padding:0 12px;border-radius:99px}h1{font-size:19px;line-height:1.4;margin:22px 0 2px}p.about{color:#e4dbe8;font-size:15px}
.go{display:block;margin-top:12px;padding:14px 18px;border-radius:24px;background:#d9691f;color:#2b2331;text-decoration:none}.go b{display:block;font-size:20px;line-height:1.4}.go span{font-size:14px;font-weight:600}.go.soft{background:#eee7f1}.go:first-of-type{margin-top:18px}
.link{display:inline-block;margin-top:14px;padding:10px;color:#e4dbe8;font-size:15px}a:focus-visible{outline:3px solid #fff;outline-offset:3px}</style></head>
<body><main><div class="postcard"><div class="postcard-in"><div class="postcard-stamp"><img src="${WEB}invite-cat.webp" alt=""><b>끼리 우표</b></div><div class="postcard-mark" aria-hidden="true"><span>끼리 우체국</span><b>${day}</b></div>
<p class="postcard-to">${to ? `${esc(to)}에게` : '보고 싶은 너에게'}</p><p class="postcard-text">${group ? `‘${esc(group)}’ 지도에` : '우리끼리 지도에'}<br>네 자리를 비워 뒀어.<br>어서 들어와!</p><div class="postcard-seats"><span class="postcard-seat">${to ? `${esc(to)} 자리` : '네 자리'}</span></div>${from ? `<p class="postcard-from">${esc(from)} 보냄</p>` : ''}</div></div>
<h1>${esc(line)}</h1><p class="about">서로 어디 있는지 지도에서 함께 보는, 우리끼리만의 공간입니다.</p>${steps}</main></body></html>`;
}
