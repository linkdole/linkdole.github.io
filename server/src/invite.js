/** 초대장 화면. 카톡에 붙여 넣으면 이 화면의 제목과 그림이 미리보기로 뜬다. 아무것도 저장하지 않는다 */
const WEB = 'https://linkdole.github.io/kkiri/';
const APK = 'https://linkdole.github.io/kkiri-app/';
const IPHONE = ''; // 애플 시험판 심사를 통과하면 TestFlight 공개 주소를 넣는다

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
  const store = android ? APK : IPHONE;
  const web = `${WEB}?${q}`;
  const go = (href, big, small, cls = '') => `<a class="go ${cls}" href="${esc(href)}"><b>${big}</b><span>${small}</span></a>`;
  const steps = store
    ? go(out(store), '1. 앱 설치하기', '이미 깔려 있으면 건너뛰세요', 'soft') + go(app, '2. 앱에서 들어가기', '설치한 뒤 이 화면으로 돌아와 누르세요') + `<a class="link" href="${esc(out(web))}">설치 없이 웹으로 들어가기</a>`
    : go(out(web), '들어가기', '이름만 정하면 바로 지도가 열립니다') + (iphone ? `<a class="link" href="${esc(app)}">끼리 앱이 있으면 앱에서 들어가기</a>` : '');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#0b3b40">
<title>${esc(title)}</title><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="눌러서 들어오세요. 회원가입 없이 우리끼리 보는 지도입니다"><meta property="og:image" content="${WEB}invite.png?2"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<link rel="icon" href="${WEB}icon.png"><style>
*{box-sizing:border-box;margin:0}body{min-height:100dvh;background:#0b3b40;color:#fff;font:17px/1.55 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;word-break:keep-all;display:grid;align-items:center;padding:calc(20px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))}
main{width:100%;max-width:420px;margin:auto;text-align:center}img{display:block;width:min(66vw,260px,32dvh);height:auto;margin:0 auto 4px;animation:in .7s cubic-bezier(.2,1.4,.4,1) both}@keyframes in{from{transform:translateY(36px) scale(.8);opacity:0}}@media(prefers-reduced-motion:reduce){img{animation:none}}
.to{color:#f6b27c;font-weight:700;font-size:18px}h1{font-size:27px;line-height:1.35;margin:2px 0 8px}p{color:#cfe0de}
.go{display:block;margin-top:12px;padding:14px 18px;border-radius:24px;background:#d9691f;color:#14262a;text-decoration:none}.go b{display:block;font-size:20px;line-height:1.4}.go span{font-size:14px;font-weight:600}.go.soft{background:#dcedeb}.go:first-of-type{margin-top:26px}
.link{display:inline-block;margin-top:14px;padding:10px;color:#cfe0de;font-size:15px}a:focus-visible{outline:3px solid #fff;outline-offset:3px}</style></head>
<body><main><img src="${WEB}invite-cat.webp" alt="" width="260" height="260">${to ? `<div class="to">${esc(to)}에게</div>` : ''}<h1>${esc(line)}</h1><p>서로 어디 있는지, 잘 도착했는지 지도에서 함께 보는 우리끼리만의 공간입니다.</p>${steps}</main></body></html>`;
}
