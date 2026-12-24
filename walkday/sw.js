// 파일을 고쳐 다시 올릴 때마다 아래 버전을 v12, v13 … 으로 올려 주세요.
const PREFIX = 'today-footprints-';
const CACHE = PREFIX + 'v11';
const FILES = [
  './', 'index.html', 'manifest.json', 'assets/bg_trail.jpg',
  'assets/cats/black_idle.png', 'assets/cats/black_jump.png', 'assets/cats/black_yawn.png', 'assets/cats/black_sleep.png',
  'assets/cats/black_walk1.png', 'assets/cats/black_walk2.png',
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
  const save = (key, r) => { if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); } return r; };
  if (request.mode === 'navigate') {
    // 화면은 새 버전을 먼저, 인터넷이 없으면 저장본으로
    e.respondWith(fetch(request).then(r => save('./', r)).catch(() => caches.open(CACHE).then(c => c.match('./'))));
    return;
  }
  // 그림은 저장본을 먼저 보여 주고 뒤에서 새 그림을 받아 둡니다. 나중에 넣은 걷는 그림과 배경도 저절로 담깁니다.
  if (request.url.includes('/assets/')) {
    e.respondWith(caches.open(CACHE).then(c => c.match(request, { ignoreSearch: true })).then(hit => {
      const net = fetch(request).then(r => save(request.url.split('?')[0], r));
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(request)).then(hit => hit || fetch(request)));
});
