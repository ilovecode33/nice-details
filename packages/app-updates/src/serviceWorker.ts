/** App-relative worker URL. It must sit at the root to control the whole app. */
export const SERVICE_WORKER_URL = '/sw.js';

export interface RegisterServiceWorkerOptions {
  /** Worker URL; defaults to `/sw.js`. */
  url?: string;
  /** Set false for development builds, where no worker is served. */
  enabled?: boolean;
}

/**
 * Registers the service worker once the page has loaded, so the first visit is
 * never slowed down by precaching. Registration failures are non-fatal: the app
 * keeps working online.
 */
export function registerServiceWorker({
  url = SERVICE_WORKER_URL,
  enabled = true,
}: RegisterServiceWorkerOptions = {}): void {
  if (!enabled) return;
  const container = globalThis.navigator?.serviceWorker;
  if (!container) return;

  const register = () => {
    void container.register(url).catch(() => undefined);
  };

  const document = globalThis.document;
  if (!document || document.readyState === 'complete') {
    register();
    return;
  }
  globalThis.addEventListener('load', register, { once: true });
}

/** Asks the browser to refetch the worker script and install a new version. */
export function requestServiceWorkerUpdate(): void {
  const container = globalThis.navigator?.serviceWorker;
  if (!container) return;
  void container
    .getRegistration()
    .then((registration) => registration?.update())
    .catch(() => undefined);
}

/**
 * Calls `onUpdateReady` when the registered worker has a new version installed
 * or waiting. The initial registration is ignored when it has no active
 * controller yet, because that worker matches the current page load.
 *
 * Returns a cleanup that stops further notifications.
 */
export function watchServiceWorkerUpdates(
  onUpdateReady: () => void,
  container: ServiceWorkerContainer | undefined = globalThis.navigator
    ?.serviceWorker,
): () => void {
  if (!container) return () => {};
  let cancelled = false;
  const markReady = () => {
    if (!cancelled) onUpdateReady();
  };

  void container
    .getRegistration()
    .then((registration) => {
      if (cancelled || !registration) return;
      if (registration.waiting) markReady();
      registration.addEventListener('updatefound', () => {
        if (!container.controller) return;
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' || worker.state === 'activated') {
            markReady();
          }
        });
      });
    })
    .catch(() => undefined);

  return () => {
    cancelled = true;
  };
}
