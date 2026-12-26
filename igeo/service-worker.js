/* 이거 뭐야? — 인터넷이 없어도 앱 화면이 열리게 해 주는 파일
   앱을 고쳐서 다시 올릴 때는 아래 버전 숫자를 하나 올려 주세요. */
const CACHE = "igeo-v4";
const FILES = ["./", "index.html", "manifest.json", "manifest-ja.json", "privacy.html", "fonts/title-ko.woff2", "fonts/title-ja.woff2",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// 이 앱의 옛 버전만 지웁니다 (같은 주소에 있는 다른 앱의 저장분은 건드리지 않음)
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith("igeo-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const { request } = e;
  // AI·가족 연결 요청은 그대로 통과. 이 앱의 파일만 다룹니다.
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  // 새 버전을 먼저 받아 보고, 인터넷이 없으면 저장해 둔 것을 보여 줍니다.
  e.respondWith(fetch(request).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy))); }
    return res;
  }).catch(async () => (await caches.match(request, { ignoreSearch: true })) || (request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});

// 앱을 닫아도 오는 알림 (서버가 보냅니다)
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "이거 뭐야?", { body: d.body || "", icon: "icons/icon-192.png", tag: d.tag || "igeo", renotify: true, vibrate: [200, 100, 200] }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(all => { const w = all.find(c => c.url.startsWith(self.registration.scope)); return w ? w.focus() : self.clients.openWindow("./"); }));
});
