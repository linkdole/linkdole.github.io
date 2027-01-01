// 화면(HTML)은 항상 새 버전을 먼저 받고, 연결이 없을 때만 저장본을 쓴다.
// 그 외 파일은 저장본을 먼저 쓰되, 이름에 해시가 붙으므로 새 버전과 섞이지 않는다.
const CACHE = 'ansim-check-v10';
const SHELL = ['./', './manifest.webmanifest', './icon-192.png?v=4'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      // 같은 주소를 쓰는 다른 앱의 저장본은 건드리지 않는다.
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('ansim-check-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith('http')) return;
  const save = (res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(request, copy));
    }
    return res;
  };
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request.url, { cache: 'no-cache' }).then(save).catch(async () => (await caches.match(request, { ignoreSearch: true })) || caches.match('./')));
    return;
  }
  e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then(save)));
});
