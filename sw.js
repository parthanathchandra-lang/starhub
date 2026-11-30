// sw.js - Starhubigdp (StarHub) Offline Shell & Network-First Service Worker
const CACHE = "starhubigdp-v5";

const SHELL = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./config.js",
  "./css/nav.css",
  "./js/nav.js",
  "./data/nav.json",
  "./icons/icon-512.png"
];

async function warmShell(cache) {
  for (const item of SHELL) {
    try {
      await cache.add(item);
    } catch {
      // Skip any optional file (e.g., config.js or offline.html) if not present
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => warmShell(cache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone());
      }
      return res;
    } catch {
      const cached = await caches.match(req);
      if (cached) return cached;

      if (req.mode === "navigate") {
        return (
          (await caches.match("./index.html")) ||
          (await caches.match("./offline.html")) ||
          new Response(
            "<h1>Starhubigdp - Offline</h1><p>Internet connection unavailable.</p>",
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" }
            }
          )
        );
      }

      return new Response("Offline", { status: 503 });
    }
  })());
});
