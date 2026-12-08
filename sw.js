// Service worker: app abre offline; preços vêm da rede quando possível.
const CACHE = "monitor-ps5-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Rede primeiro (dados e página sempre atualizados), cache como reserva offline.
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); const key = url.pathname.endsWith("precos.json") ? new Request(url.origin + url.pathname) : e.request; caches.open(CACHE).then(c => c.put(key, copy)); }
      return r;
    }).catch(() => caches.match(url.pathname.endsWith("precos.json") ? new Request(url.origin + url.pathname) : e.request).then(m => m || caches.match("index.html")))
  );
});
