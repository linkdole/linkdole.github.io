// 앱을 고칠 때마다 index.html의 VERSION과 함께 올려 주세요.
const PREFIX = 'today-one-cut-';
const CACHE = PREFIX + 'v5';
const SHELL = [
  './', './index.html', './manifest.json', './manifest.ja.json', './privacy.html',
  './fonts/gowun-dodum.woff2', './fonts/nanum-pen.woff2',
  './fonts/gowun-dodum-latin.woff2', './fonts/nanum-pen-latin.woff2', './fonts/ui-ja.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // 같은 주소를 쓰는 다른 앱의 캐시는 건드리지 않는다
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const home = new URL('./', self.registration.scope).pathname;
  const path = new URL(request.url).pathname;
  if (request.mode === 'navigate') {
    // 화면은 새 버전 우선, 인터넷이 없으면 저장된 화면
    e.respondWith(fetch(request).then(res => {
      if (res.ok && path === home) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./index.html', copy))); }
      return res;
    }).catch(() => path === home + 'ja/' ? Response.redirect(home + '?lang=ja')
      : caches.open(CACHE).then(c => c.match(path.endsWith('privacy.html') ? './privacy.html' : './index.html'))));
    return;
  }
  // 일본어 손글씨체는 커서, 처음 쓸 때 한 번 받아 두고 그 뒤로는 저장된 것을 쓴다
  e.respondWith(caches.open(CACHE).then(c => c.match(request).then(hit => hit || fetch(request).then(res => {
    if (res.ok && path.startsWith(home + 'fonts/')) e.waitUntil(c.put(request, res.clone()));
    return res;
  }))));
});
