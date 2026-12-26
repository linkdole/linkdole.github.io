// 앱을 고칠 때마다 이 숫자와 index.html 의 APP_VERSION 을 함께 올려 주세요.
const PREFIX = 'anbukok-';
const CACHE = PREFIX + 'v14';
const SHELL = ['./', './manifest.json', './manifest.ja.json', './firebase-sdk.js', './privacy.html',
  './fonts/do-hyeon-ko.woff2', './fonts/zen-maru-ja.woff2', './fonts/round-ko.woff2', './fonts/logo-ko.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));

// 같은 주소를 쓰는 다른 앱의 캐시는 건드리지 않는다
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return; // Firebase 통신은 그대로 통과
  if (request.mode === 'navigate' && /\/(index\.html)?$/.test(new URL(request.url).pathname)) { // 화면은 새 버전 먼저, 인터넷이 없으면 저장된 화면
    e.respondWith(fetch(request).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); }
      return res;
    }).catch(() => caches.open(CACHE).then(c => c.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(request)).then(hit => hit || fetch(request)));
});

// 앱이 닫혀 있어도 오는 알림 (알림 서버가 보낸다)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  const sos = d.type === 'sos';
  e.waitUntil(self.registration.showNotification(d.title || '안부 콕', {
    body: d.body || '', icon: 'icons/icon-192.png', tag: d.tag || 'anbu', renotify: true, silent: false,
    requireInteraction: sos, vibrate: sos ? [400, 150, 400, 150, 400, 150, 400] : [200, 100, 200]
  }));
});

// 알림을 누르면 앱을 앞으로
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(ws => ws[0] ? ws[0].focus() : self.clients.openWindow('./')));
});
