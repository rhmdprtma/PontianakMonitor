/*
 * PontianakMonitor X
 * Command Center by Tama-ID
 * Service Worker V3.0
 */

"use strict";

const CACHE_NAME = "pontianakmonitor-x-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./media/icon.png",
  "./media/logo.png"
];

// Domain data eksternal yang tidak boleh disimpan sebagai cache aplikasi.
const LIVE_DOMAINS = [
  "opensky-network.org",
  "open-meteo.com",
  "rainviewer.com",
  "wheretheiss.at",
  "bmkg.go.id",
  "embedpanda.pontianak.go.id",
  "youtube.com",
  "googlevideo.com",
  "tile.openstreetmap.org",
  "arcgisonline.com",
  "cartocdn.com",
  "allorigins.win"
];

function isLiveDomain(hostname) {
  return LIVE_DOMAINS.some(domain =>
    hostname === domain ||
    hostname.endsWith("." + domain)
  );
}

/* INSTALL */

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.all(
      APP_FILES.map(async file => {
        try {
          const response = await fetch(file, {
            cache: "reload"
          });

          if (response.ok) {
            await cache.put(file, response);
          }
        } catch (error) {
          console.warn(
            "[PMX] Gagal menyimpan cache:",
            file,
            error
          );
        }
      })
    );

    await self.skipWaiting();
  })());
});

/* ACTIVATE */

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();

    await Promise.all(
      cacheNames
        .filter(name =>
          name.startsWith("pontianakmonitor-x-") &&
          name !== CACHE_NAME
        )
        .map(name => caches.delete(name))
    );

    await self.clients.claim();

    console.log("[PMX] Service Worker aktif:", CACHE_NAME);
  })());
});

/* FETCH */

self.addEventListener("fetch", event => {
  const request = event.request;

  // Hanya menangani permintaan GET.
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // Jangan cache API, radar, CCTV, dan data eksternal.
  if (isLiveDomain(url.hostname)) {
    return;
  }

  // Hanya cache aset dari domain aplikasi sendiri.
  if (url.origin !== self.location.origin) {
    return;
  }

  // Navigasi halaman: utamakan jaringan.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);

          await cache.put(
            "./index.html",
            response.clone()
          );
        }

        return response;

      } catch (error) {
        const cachedPage = await caches.match("./index.html");

        if (cachedPage) {
          return cachedPage;
        }

        return new Response(
          "PontianakMonitor X sedang offline dan halaman belum tersedia di cache.",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          }
        );
      }
    })());

    return;
  }

  // Aset lokal: cache-first.
  event.respondWith((async () => {
    const cached = await caches.match(request);

    if (cached) {
      return cached;
    }

    try {
      const response = await fetch(request);

      if (
        response.ok &&
        response.type === "basic"
      ) {
        const cache = await caches.open(CACHE_NAME);

        await cache.put(
          request,
          response.clone()
        );
      }

      return response;

    } catch (error) {
      return new Response(
        "Aset tidak tersedia saat offline.",
        {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        }
      );
    }
  })());
});

console.log("[PMX] Service Worker V3 siap.");
