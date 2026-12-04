 /* sw.js — Zero-Dependency Service Worker (v2.4.0) */
const CACHE_VERSION = "v2.4.0";
const CACHE_PREFIX = "starhub-";
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${CACHE_VERSION}`;

const MAX_RUNTIME_ENTRIES = 100;
const NETWORK_TIMEOUT_MS = 4000;

const OFFLINE_FALLBACK_HTML =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:540px;margin:12vh auto;padding:0 20px;line-height:1.5;color:#111}button{margin-top:12px;padding:8px 14px;cursor:pointer}</style><h1>Starhub — Offline</h1><p>No internet connection right now. Cached pages and media remain available.</p><button onclick="location.reload()">Retry</button></html>';

const SCOPE_URL = self.registration.scope;
const resolveUrl = (path) => new URL(path, SCOPE_URL).href;

// 1. Verified core shell files
const CORE_PRECACHE_PATHS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./css/styles.css",
  "./css/nav.css",
  "./js/starhub-core.js",
  "./js/nav.js",
  "./js/app.js"
];

// 2. Optional / planned files (cached when available; ignored if missing)
const PLANNED_PRECACHE_PATHS = [
  "./about.html",
  "./contact.html",
  "./watch.html",
  "./config.js",
  "./css/tokens.css",
  "./css/layout.css",
  "./css/components.css",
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

const STATIC_DESTINATIONS = new Set(["style", "script", "font", "image", "audio", "video"]);
const trimLocks = new Map();

function isCacheableResponse(response) {
  if (!response || response.status !== 200) return false;
  if (
    response.type === "opaque" ||
    response.type === "opaqueredirect" ||
    response.type === "partial"
  ) {
    return false;
  }

  const cacheControl = response.headers.get("Cache-Control") || "";
  if (/\b(no-store|private)\b/i.test(cacheControl)) return false;

  const vary = response.headers.get("Vary") || "";
  if (vary.trim() === "*") return false;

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
  if (maxEntries <= 0) return Promise.resolve();
  if (trimLocks.has(cacheName)) {
    return trimLocks.get(cacheName);
  }

  const task = (async () => {
    try {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      if (keys.length <= maxEntries) return;

      const excess = keys.length - maxEntries;
      await Promise.allSettled(
        keys.slice(0, excess).map((key) => cache.delete(key))
      );
    } finally {
      trimLocks.delete(cacheName);
    }
  })();

  trimLocks.set(cacheName, task);
  return task;
}

async function pruneCacheFraction(cacheName, fraction = 0.5) {
  const clamped = Math.min(Math.max(fraction, 0), 1);
  if (clamped <= 0) return;

  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const dropCount = Math.ceil(keys.length * clamped);
  if (dropCount <= 0) return;

  await Promise.allSettled(
    keys.slice(0, dropCount).map((key) => cache.delete(key))
  );
}

async function safePutCache(cache, requestOrUrl, response) {
  if (!isCacheableResponse(response)) return;
  try {
    await cache.put(requestOrUrl, response.clone());
  } catch {
    // Ignore quota or invalid-request cache write errors
  }
}

async function collectManifestPaths() {
  try {
    const manifestUrl = resolveUrl("./manifest.json");
    const res = await fetch(new Request(manifestUrl, { cache: "no-cache" }));
    if (!res.ok) return [];
    const data = await res.json();
    const discovered = new Set();

    if (data && typeof data.start_url === "string") {
      discovered.add(data.start_url);
    }
    if (Array.isArray(data && data.icons)) {
      for (const icon of data.icons) {
        if (icon && typeof icon.src === "string") {
          discovered.add(icon.src);
        }
      }
    }
    return Array.from(discovered);
  } catch {
    return [];
  }
}

async function precacheList(cache, paths, { logMissing = false } = {}) {
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  await Promise.allSettled(
    uniquePaths.map(async (path) => {
      try {
        const url = resolveUrl(path);
        const req = new Request(url, { cache: "reload" });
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
      const manifestPaths = await collectManifestPaths();
      const allOptionalPaths = [...PLANNED_PRECACHE_PATHS, ...manifestPaths];

      await precacheList(cache, CORE_PRECACHE_PATHS, { logMissing: true });
      await precacheList(cache, allOptionalPaths, { logMissing: false });
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([STATIC_CACHE, RUNTIME_CACHE]);
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.allSettled(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && !allowedCaches.has(key))
          .map((key) => caches.delete(key))
      );
      await trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (!event.data || typeof event.data !== "object") return;

  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data.type === "CLEAR_RUNTIME_CACHE") {
    event.waitUntil(caches.delete(RUNTIME_CACHE));
  } else if (event.data.type === "PRUNE_RUNTIME_CACHE") {
    const fraction = typeof event.data.fraction === "number" ? event.data.fraction : 0.5;
    event.waitUntil(pruneCacheFraction(RUNTIME_CACHE, fraction));
  }
});

async function handleApiRequest(event) {
  try {
    return await fetchWithTimeout(event.request);
  } catch {
    return new Response(
      JSON.stringify({ error: "offline", message: "Network unavailable for API call." }),
      {
        status: 503,
        statusText: "Service Unavailable",
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}

async function handleNavigationRequest(event) {
  const { request } = event;
  const runtimeCache = await caches.open(RUNTIME_CACHE);
  const staticCache = await caches.open(STATIC_CACHE);

  try {
    const networkResponse = await fetchWithTimeout(request);
    if (isCacheableResponse(networkResponse)) {
      await safePutCache(runtimeCache, request, networkResponse);
      await trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
    }
    return networkResponse;
  } catch {
    const exactMatch =
      (await runtimeCache.match(request, { ignoreSearch: false })) ||
      (await runtimeCache.match(request, { ignoreSearch: true })) ||
      (await staticCache.match(request, { ignoreSearch: true })) ||
      (await staticCache.match(resolveUrl("./index.html")));

    if (exactMatch) return exactMatch;

    const offlinePage = await staticCache.match(resolveUrl("./offline.html"));
    if (offlinePage) return offlinePage;

    return new Response(OFFLINE_FALLBACK_HTML, {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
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
        await safePutCache(runtimeCache, request, networkResponse);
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
  if (networkResponse) return networkResponse;

  return new Response("", {
    status: 504,
    statusText: "Gateway Timeout"
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  if (url.origin !== self.location.origin || request.headers.has("range")) {
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    event.respondWith(handleApiRequest(event));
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
