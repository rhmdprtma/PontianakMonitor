// PontianakMonitor by Tama-ID — Service Worker v2.0
"use strict";
const CACHE_PREFIX = "pontianakmonitor";
const CACHE_NAME = `${CACHE_PREFIX}-v2`;
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./media/icon.png",
  "./media/logo.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each available same-origin shell asset independently.
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, {cache:"reload"});
        if (response.ok && response.type === "basic") await cache.put(path, response);
      } catch (_) {
        // Missing optional assets must not prevent SW installation.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key =>
      key.startsWith(CACHE_PREFIX + "-") && key !== CACHE_NAME
    ).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Do not intercept third-party APIs, map tiles, video embeds, or CDN requests.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put("./index.html", response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match("./index.html")) ||
          new Response("PontianakMonitor sedang offline dan halaman belum tersimpan.", {
            status: 503, headers: {"Content-Type":"text/plain; charset=utf-8"}
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return new Response("", {status: 504, statusText:"Offline"});
    }
  })());
});
