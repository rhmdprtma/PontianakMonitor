// PontianakMonitor by Tama-ID - Service Worker v1.0
const CACHE_NAME = "pontianakmonitor-v1";
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./media/icon.png",
  "./media/logo.png",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((key) => { if (key !== CACHE_NAME) return caches.delete(key); }))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.url.includes("opensky-network.org") || e.request.url.includes("open-meteo.com") || e.request.url.includes("youtube.com") || e.request.url.includes("embedpanda.pontianak.go.id") || e.request.url.includes("tile.openstreetmap.org")) {
    return;
  }
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        return caches.open(CACHE_NAME).then((cache) => { cache.put(e.request, res.clone()); return res; });
      }).catch(() => {
        if (e.request.destination === "document") return caches.match("./index.html");
      });
    })
  );
});
