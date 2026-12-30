// 파일을 바꿔 올릴 때마다 숫자를 올려 주세요 (v1 → v2)
const CACHE = 'yaong-flight-v61';
const FILES = ['./', 'index.html', 'manifest.json', 'manifest.ja.json', 'privacy.html', 'ja/privacy.html',
  'assets/black.webp', 'assets/tabby.webp', 'assets/cheese.webp', 'assets/white.webp',
  'assets/lid-black.webp', 'assets/lid-tabby.webp', 'assets/lid-cheese.webp', 'assets/lid-white.webp',
  ...['black', 'tabby', 'cheese', 'white'].flatMap(k => ['w1', 'w2', 'yawn', 'sleep'].map(p => `assets/${k}-${p}.webp`)),
  'assets/cloud.webp', 'assets/cloud-gold.webp', 'assets/cloud-dusk.webp', 'assets/cloud-night.webp', 'assets/cloud-dawn.webp', ...['jeju', 'seoul', 'fukuoka', 'osaka', 'kyoto', 'tokyo', 'sapporo', 'paris', 'london', 'newyork'].map(n => `assets/views/${n}-s.jpg`), ...['rome', 'venice', 'barcelona', 'zurich', 'sydney', 'bangkok', 'singapore', 'taipei', 'losangeles', 'reykjavik', 'honolulu', 'saipan', 'guam', 'lasvegas', 'interlaken', 'athens', 'santorini', 'lisbon', 'budapest', 'amsterdam', 'prague', 'hanoi', 'sanfrancisco', 'istanbul', 'petra', 'jerusalem', 'dubai', 'cebu', 'siemreap', 'bali', 'kotakinabalu'].map(n => `assets/cities/${n}-s.jpg`), ...['front','blink','r1','r2','br','back','left','sit','half','nap'].flatMap(n => ['black','tabby','cheese','white'].filter(k => n !== 'br' || k < 'c' || k === 'tabby').map(k => `assets/cats/${k}-${n}.webp?32`)),
  'assets/home-sky.webp', 'assets/plane.webp', 'assets/airport.webp', 'assets/carrier.webp?50', 'assets/port-paris.webp', 'assets/port-dubai.webp', 'assets/port-tokyo.webp', 'assets/ink.webp', 'assets/villain-cat.webp', 'assets/villain-face.webp', 'assets/map.json', 'assets/icon-192.png', 'assets/icon-512.png',
  'fonts/Jua-Regular.woff2', 'fonts/NanumSquareRound-B.woff2', 'fonts/MPlusRounded-Num2.woff2',
  'fonts/MPlusRounded-Words.woff2', 'fonts/MPlusRounded-Ja.woff2', 'fonts/MPlusRounded-JaBold.woff2'];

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
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.url.includes('/videos/')) return; // 영상은 화면 쪽에서 따로 저장함
  if (r.mode === 'navigate') { // 화면은 새 버전 먼저, 인터넷이 없으면 저장된 것
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(), p = new URL(r.url).pathname, k = /(privacy|music)\.html$/.test(p) ? r.url.split('?')[0] : /\/ja\//.test(p) ? null : 'index.html'; if (k) e.waitUntil(caches.open(CACHE).then(c => c.put(k, copy))); }
      return res;
    }).catch(() => caches.open(CACHE).then(c => c.match(/(privacy|music)\.html$/.test(new URL(r.url).pathname) ? r : 'index.html', {ignoreSearch:true}))));
    return;
  }
  const later = /\/(sounds|views|cities|audio)\//.test(r.url); // 소리와 창밖 사진은 처음 쓸 때 저장해 두고, 다음부터는 인터넷 없이도 나옴
  e.respondWith(caches.open(CACHE).then(c => c.match(r, {ignoreSearch:true}).then(hit => hit || fetch(r).then(res => {
    if (later && res.status === 200) e.waitUntil(c.put(r, res.clone()));
    return res;
  }))));
});
