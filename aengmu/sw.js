// 앱을 고쳐 올릴 때 숫자를 하나 올려 주세요 (v22 → v23)
const CACHE = "aengmu-v22";
const FILES = ["./", "manifest.json", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f,{cache:"reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  // 같은 주소(github.io)의 다른 앱 캐시는 건드리지 않습니다.
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("aengmu-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return; // Gemini 요청은 저장하지 않음
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !font) return;
  const save = r => { if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; };
  if (e.request.mode === "navigate") // 화면은 최신 것 먼저, 인터넷이 없으면 저장된 것
    e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(save).catch(async () => (await caches.match(e.request)) || caches.match("./")));
  else
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)));
});
