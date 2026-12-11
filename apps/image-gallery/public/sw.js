/* Gallery service worker.
 *
 * Deliberately conservative: it ONLY caches immutable hashed assets and
 * uploaded images. It never intercepts the deployment-update surface
 * (navigation, /index.html, /version.json, /api/*), so version polling and the
 * in-place JS/CSS hot-swap keep working exactly as before.
 */

const CACHE = "gallery-cache-v1";

self.addEventListener("install", () => {
  // Activate immediately instead of waiting for old tabs to close.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("gallery-cache-") && k !== CACHE)
          .map((k) => caches.delete(k)),
      );
      // Take control of already-open pages (the display may be one).
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Dev servers (localhost / 127.0.0.1) serve UNHASHED /static/js/index.js and
  // rely on HMR. Caching those would freeze source updates, so in dev the SW
  // stays registered and active but transparently lets every request hit the
  // network — identical registration, safe behaviour.
  const devHost =
    url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  if (devHost) return;

  const p = url.pathname;

  // Never cache anything that drives updates or carries live data. Let the
  // browser go straight to the network so hot-swap / version polling see the
  // fresh deployment.
  if (
    p === "/" ||
    p === "/index.html" ||
    p === "/version.json" ||
    p.endsWith(".json") ||
    p.startsWith("/api/")
  ) {
    return;
  }

  // Content-hashed, immutable assets — safe to keep forever.
  if (p.startsWith("/static/")) {
    event.respondWith(cacheFirst(req));
    return;
  }

  // Uploaded images — serve from cache instantly, refresh in the background.
  if (p.startsWith("/uploads/")) {
    event.respondWith(staleWhileRevalidate(req));
  }
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const network = fetch(req)
    .then((res) => {
      if (res && res.ok) cache.put(req, res.clone());
      else if (res && res.status === 404 && hit) cache.delete(req);
      return res;
    })
    .catch(() => hit);
  return hit || network;
}
