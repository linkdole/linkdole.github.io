// 파일을 고쳐 다시 올릴 때마다 아래 버전을 v2, v3 … 으로 올려 주세요.
const PREFIX = 'today-footprints-';
const CACHE = PREFIX + 'v1';
const FILES = [
  './', 'index.html', 'manifest.json', 'character.png',
  'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/jua-korean.woff2', 'fonts/jua-latin.woff2',
  'fonts/gowun-dodum-korean.woff2', 'fonts/gowun-dodum-latin.woff2'
];

self.addEventListener('install', e => {
  // 파일 하나가 없어도 설치가 멈추지 않게 하나씩 담습니다.
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // 같은 주소를 쓰는 다른 앱의 캐시는 건드리지 않습니다.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    // 화면은 새 버전을 먼저, 인터넷이 없으면 저장본으로
    e.respondWith(fetch(request).then(r => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); }
      return r;
    }).catch(() => caches.open(CACHE).then(c => c.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(request)).then(hit => hit || fetch(request)));
});
