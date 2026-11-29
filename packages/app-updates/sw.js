/* Service worker for the app-updates package.
 *
 * Serve this file from the app root as `/sw.js` (copy it during the build) and
 * register it with `registerServiceWorker()` from the package entry.
 *
 * Contract with the page helpers:
 * - `?__version_check=<ts>` requests bypass the cache entirely, so an offline
 *   version check fails instead of reporting cached markup as deployed.
 * - `?__refresh=<ts>` is the one-shot update navigation from `updateNavigationUrl()`.
 *   It is answered with network markup, and the cached shell is only rewritten
 *   before that response settles, so the next open cannot race the rewrite.
 * - Markup navigations are served from cache and revalidated in the background.
 * - Hashed assets, icons, and the manifest are cache-first with a network fill.
 *
 * Cache reads go through this worker's own cache handle, never the global
 * `caches.match()`. A global match walks every cache on the origin in creation
 * order, so a shell left behind by an earlier worker (a different cache name
 * from an older release) would shadow the fresh copy forever.
 */
const CACHE = 'app-updates-shell-v1';
const CACHE_PREFIX = 'app-updates-';
const SHELL = ['/', '/index.html'];

const openCache = () => caches.open(CACHE);

self.addEventListener('install', (event) => {
  event.waitUntil(
    openCache()
      .then((cache) =>
        Promise.all(
          SHELL.map((url) =>
            // Bypass the HTTP cache so a fresh worker cache cannot be seeded
            // with old markup.
            fetch(url, { cache: 'reload' })
              .then((response) => (response.ok ? cache.put(url, response) : undefined))
              .catch(() => undefined),
          ),
        ),
      )
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Version checks must fail offline instead of reporting a cached app shell
  // as the latest deployed version.
  if (url.searchParams.has('__version_check')) {
    event.respondWith(fetch(request));
    return;
  }

  const cacheHtml = (cache, response, targetUrl) => {
    if (!response.ok) return undefined;
    const ops = [cache.put(request, response.clone())];
    if (targetUrl.pathname === '/') {
      ops.push(cache.put('/', response.clone()));
      ops.push(cache.put('/index.html', response.clone()));
    }
    return Promise.all(ops).catch(() => undefined);
  };

  // Update navigation: answer with network markup and refresh the cached shell
  // before the response settles, so the next open is never stale.
  if (url.searchParams.has('__refresh')) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch('/', { cache: 'no-store' });
          if (response.ok) {
            try {
              const cache = await openCache();
              await Promise.all([
                cache.put('/', response.clone()),
                cache.put('/index.html', response.clone()),
              ]);
            } catch {
              // Serving the fresh markup still beats failing the update.
            }
          }
          return response;
        } catch {
          // Offline: keep the last good shell instead of an error page.
          const cache = await openCache().catch(() => undefined);
          return (
            (await cache?.match('/')) ??
            (await cache?.match('/index.html')) ??
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  // Markup navigation: serve the cached shell immediately, revalidate after.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await openCache();
        const revalidate = () =>
          fetch(request, { cache: 'no-cache' })
            .then((response) => cacheHtml(cache, response, url))
            .catch(() => undefined);

        const cached = await cache.match(request);
        if (cached) {
          event.waitUntil(revalidate());
          return cached;
        }
        const shell =
          (await cache.match('/')) ?? (await cache.match('/index.html'));
        if (shell) {
          event.waitUntil(revalidate());
          return shell;
        }
        try {
          const response = await fetch(request);
          event.waitUntil(cacheHtml(cache, response, url));
          return response;
        } catch {
          return Response.error();
        }
      })(),
    );
    return;
  }

  // Hashed static assets, manifest, and icons: cache-first with network fill.
  event.respondWith(
    (async () => {
      const cache = await openCache();
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(cache.put(request, copy).catch(() => undefined));
      }
      return response;
    })(),
  );
});
