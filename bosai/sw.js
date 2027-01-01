// 오프라인 저장. 앱 파일을 고치면 VERSION 을 올려야 휴대폰에 새 내용이 내려갑니다.
const PREFIX = "bosai-check-";
const VERSION = "v13";
const CACHE = PREFIX + VERSION;
const FILES = ["./", "index.html", "privacy.html", "manifest.json", "manifest-ja.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png",
  ...["bag","stock","plan","light","whistle","bagFood","bagLight","bagPower","bagAid","bagWarm","bagGlove","bagCash","stWater","stFood","stStove","stToilet","stFire","stClean","plShelter","plFamily","plValve","sos119","sos112","police","guide","tabCheck","tabExpiry","tabCard","quake1","quake2","quake3","quake4","cpr1","cpr2","cpr3","cpr4","cpr5","cprHand"].map(n => `icons/pics/${n}.webp`)];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // 같은 주소에 올린 다른 앱의 저장분은 건드리지 않습니다
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.mode === "navigate" && /\/ja\/(index\.html)?$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(Response.redirect(self.registration.scope + "?lang=ja")); return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request.mode === "navigate" && !/privacy\.html$/.test(new URL(e.request.url).pathname) ? "index.html" : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
