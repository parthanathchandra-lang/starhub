/* sw.js — Final Zero-Dependency Service Worker (v2.2.0) */
const CACHE_VERSION = "v2.2.0";
const STATIC_CACHE = `starhub-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `starhub-runtime-${CACHE_VERSION}`;
const MAX_RUNTIME_ENTRIES = 80;
const NETWORK_TIMEOUT_MS = 4000;

const SCOPE_URL = self.registration.scope;
const resolveUrl = (path) => new URL(path, SCOPE_URL).href;

// 1. Verified core shell files (keep strictly to files that exist right now)
const CORE_PRECACHE_PATHS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/app.js"
];

// 2. Optional / future-planned assets (cached if present; safely skipped if missing or 404)
const PLANNED_PRECACHE_PATHS = [
  "./about.html",
  "./contact.html",
  "./config.js",
  "./css/nav.css",
  "./css/tokens.css",
  "./css/layout.css",
  "./css/components.css",
  "./js/nav.js",
  "./js/router.js",
  "./js/state.js",
  "./js/idb-sync.js",
  "./js/player.js",
  "./js/studio.js",
  "./js/ledger.js",
  "./js/ai-router.js",
  "./data/nav.json",
  "./components/header.js",
  "./components/sidebar.js",
  "./components/video-card.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

const STATIC_DESTINATIONS = new Set(["style", "script", "font", "image"]);
const trimLocks = new Map();

function isCacheableResponse(response) {
  if (!response || !response.ok || response.status !== 200) return false;
  if (response.type === "opaque" || response.type === "partial") return false;
  const cacheControl = response.headers.get("Cache-Control") || "";
  if (/no-store/i.test(cacheControl)) return false;
  return true;
}

async function fetchWithTimeout(request, timeoutMs = NETWORK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function trimCache(cacheName, maxEntries = MAX_RUNTIME_ENTRIES) {
  if (trimLocks.has(cacheName)) {
    return trimLocks.get(cacheName);
  }

  const task = (async () => {
    try {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      if (keys.length <= maxEntries) return;
      const excess = keys.length - maxEntries;
      await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
    } finally {
      trimLocks.delete(cacheName);
    }
  })();

  trimLocks.set(cacheName, task);
  return task;
}

async function precacheList(cache, paths, { logMissing = false } = {}) {
  await Promise.allSettled(
    paths.map(async (path) => {
      try {
        const url = resolveUrl(path);
        const req = new Request(url, { cache: "no-cache" });
        const res = await fetch(req);
        if (isCacheableResponse(res)) {
          await cache.put(url, res);
        } else if (logMissing) {
          console.warn("[SW] Non-cacheable core asset:", path, res && res.status);
        }
      } catch (err) {
        if (logMissing) {
          console.warn("[SW] Failed to precache core asset:", path, err);
        }
      }
    })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await precacheList(cache, CORE_PRECACHE_PATHS, { logMissing: true });
      await precacheList(cache, PLANNED_PRECACHE_PATHS, { logMissing: false });
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([STATIC_CACHE, RUNTIME_CACHE]);
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => !allowedCaches.has(key))
          .map((key) => caches.delete(key))
      );
      await trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function handleNavigationRequest(event) {
  const { request } = event;
  const runtimeCache = await caches.open(RUNTIME_CACHE);
  const staticCache = await caches.open(STATIC_CACHE);

  try {
    const networkResponse = await fetchWithTimeout(request);
    if (isCacheableResponse(networkResponse)) {
      await runtimeCache.put(request, networkResponse.clone());
      await trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
    }
    return networkResponse;
  } catch {
    const exactMatch =
      (await runtimeCache.match(request)) || (await staticCache.match(request));
    if (exactMatch) return exactMatch;

    const offlinePage = await staticCache.match(resolveUrl("./offline.html"));
    if (offlinePage) return offlinePage;

    return new Response(
      '<!doctype html><html lang="en"><meta charset="utf-8"><title>Offline</title><h1>Starhubigdp - Offline</h1><p>Internet connection unavailable.</p></html>',
      {
        status: 503,
        headers: { "Content-Type": "text/html; charset=utf-8" }
      }
    );
  }
}

async function handleStaticAssetRequest(event) {
  const { request } = event;
  const runtimeCache = await caches.open(RUNTIME_CACHE);
  const staticCache = await caches.open(STATIC_CACHE);

  const cachedResponse =
    (await staticCache.match(request)) || (await runtimeCache.match(request));

  const revalidatePromise = fetch(request)
    .then(async (networkResponse) => {
      if (isCacheableResponse(networkResponse)) {
        await runtimeCache.put(request, networkResponse.clone());
        await trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cachedResponse) {
    event.waitUntil(revalidatePromise);
    return cachedResponse;
  }

  const networkResponse = await revalidatePromise;
  return networkResponse || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    request.headers.has("range")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigationRequest(event));
    return;
  }

  if (STATIC_DESTINATIONS.has(request.destination)) {
    event.respondWith(handleStaticAssetRequest(event));
  }
});
