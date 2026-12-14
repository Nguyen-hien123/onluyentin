// Chinh phục Tin 11 — lưu app trên máy để mở được khi mất mạng. Bản: 20261214-phuluc
const BAN = "olt-20261214-phuluc", TEP = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("olt-") && k !== BAN).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;           // sổ điểm Google Sheet, Google Form đi thẳng, không qua đây
  const goc = new URL("./", self.location).pathname;
  if (r.mode === "navigate" && u.pathname !== goc && u.pathname !== goc + "index.html") return; // phụ lục (sách lật…) đi thẳng, không ghi đè bản app đã lưu
  if (r.mode === "navigate") {                                               // có mạng: lấy bản mới nhất của cô; mất mạng: dùng bản đã lưu
    e.respondWith(fetch(r.url, { cache: "no-cache" }).then(x => { const y = x.clone(); caches.open(BAN).then(c => c.put("index.html", y)); return x; })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(r).then(x => x || fetch(r)));
});
