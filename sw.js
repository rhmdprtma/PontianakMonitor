// PontianakMonitor X by Tama-ID - Service Worker v2
const CACHE_NAME = "pontianakmonitor-x-v2";
const FILES = ["./","./index.html","./manifest.json","./media/icon.png","./media/logo.png",
"https://unpkg.com/leaflet@1.9.4/dist/leaflet.css","https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>k!==CACHE_NAME&&caches.delete(k)))));self.clients.claim();});
self.addEventListener("fetch",e=>{
  const u=e.request.url;
  // SEMUA DATA LIVE JANGAN DI-CACHE
  if(u.includes("opensky")||u.includes("open-meteo")||u.includes("rainviewer")||u.includes("wheretheiss")||
     u.includes("bmkg.go.id")||u.includes("embedpanda")||u.includes("youtube")||u.includes("tile")||
     u.includes("arcgisonline")||u.includes("cartocdn")||u.includes("allorigins")) return;
  e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(r=>{
    return caches.open(CACHE_NAME).then(cache=>{cache.put(e.request,r.clone());return r;});
  }).catch(()=>e.request.destination==="document"&&caches.match("./index.html"))));
});
