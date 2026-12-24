// 파일을 바꿔 올릴 때마다 숫자를 올려 주세요 (v1 → v2)
const CACHE = 'yaong-flight-v16';
const FILES = ['./', 'index.html', 'manifest.json', 'manifest.ja.json',
  'assets/black.png', 'assets/tabby.png', 'assets/cheese.png', 'assets/white.png',
  'assets/lid-black.webp', 'assets/lid-tabby.webp', 'assets/lid-cheese.webp', 'assets/lid-white.webp',
  'assets/cloud.webp', ...['jeju', 'seoul', 'fukuoka', 'osaka', 'kyoto', 'tokyo', 'sapporo', 'paris', 'london', 'newyork'].map(n => `assets/views/${n}-s.jpg`),
  'assets/icon-192.png', 'assets/icon-512.png',
  'fonts/Jua-Regular.woff2', 'fonts/GowunDodum-Regular.woff2', 'fonts/MPlusRounded-Num2.woff2',
  'fonts/MPlusRounded-Ja.woff2', 'fonts/MPlusRounded-JaBold.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 같은 주소를 쓰는 다른 앱의 저장분은 건드리지 않음
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('yaong-flight-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') { // 화면은 새 버전 먼저, 인터넷이 없으면 저장된 것
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('index.html', copy))); }
      return res;
    }).catch(() => caches.open(CACHE).then(c => c.match('index.html'))));
    return;
  }
  const later = /\/(sounds|views|videos)\//.test(r.url); // 소리와 창밖 사진은 처음 쓸 때 저장해 두고, 다음부터는 인터넷 없이도 나옴
  const part = /bytes=(\d+)-(\d*)/.exec(r.headers.get('range') || ''); // 아이폰은 영상을 조각으로 나눠 달라고 함
  if (part){
    e.respondWith(caches.open(CACHE).then(c => c.match(r.url)).then(async hit => {
      if (!hit) return fetch(r);
      const b = await hit.blob(), from = +part[1], to = Math.min(part[2] ? +part[2] : b.size-1, b.size-1);
      return new Response(b.slice(from, to+1), {status:206, headers:{'Content-Type':hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range':`bytes ${from}-${to}/${b.size}`, 'Content-Length':to-from+1, 'Accept-Ranges':'bytes'}});
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => {
    if (later && res.status === 200) e.waitUntil(c.put(r, res.clone()));
    return res;
  }))));
});
