import type { Logger } from "@ilovecode33/logger";

export interface PageViewTrackerTarget {
  location?: {
    href: string;
    pathname: string;
    host: string;
    search?: string;
    hash?: string;
  };
  document?: {
    title?: string;
    referrer?: string;
  };
  history?: {
    pushState: History["pushState"];
    replaceState: History["replaceState"];
  };
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface PageViewTrackerOptions {
  /** Event name emitted for each page view. Defaults to PostHog's `"$pageview"`. */
  eventName?: string;
  /** Whether to capture the initial page load immediately. Defaults to `true`. */
  captureInitial?: boolean;
  /** Optional target override for tests. Defaults to `window`. */
  target?: PageViewTrackerTarget | null;
}

/**
 * Tracks initial page load and SPA route changes (`pushState`, `replaceState`,
 * `popstate`, `hashchange`) as `$pageview` events on `logger`. Consecutive
 * identical URLs are deduplicated so `replaceState` or duplicate events never
 * double-count PV. Returns a cleanup function that restores patched history
 * methods and removes listeners.
 */
export function attachPageViewTracker(
  logger: Logger,
  options: PageViewTrackerOptions = {},
): () => void {
  const target: PageViewTrackerTarget | null =
    options.target !== undefined
      ? options.target
      : typeof window !== "undefined"
        ? {
            location: window.location,
            document: typeof document !== "undefined" ? document : undefined,
            history: window.history,
            addEventListener: window.addEventListener.bind(window),
            removeEventListener: window.removeEventListener.bind(window),
          }
        : null;

  if (!target?.location) return () => {};

  const eventName = options.eventName ?? "$pageview";
  let lastUrl: string | undefined;

  const capture = () => {
    const loc = target.location;
    if (!loc) return;
    const currentUrl = loc.href;
    if (currentUrl === lastUrl) return;
    lastUrl = currentUrl;

    const referrer = target.document?.referrer;
    const title = target.document?.title;

    logger.event(eventName, {
      $current_url: currentUrl,
      $pathname: loc.pathname,
      $host: loc.host,
      ...(referrer ? { $referrer: referrer } : {}),
      ...(title ? { $title: title } : {}),
    });
  };

  if (options.captureInitial ?? true) {
    capture();
  }

  const history = target.history;
  const originalPushState = history?.pushState;
  const originalReplaceState = history?.replaceState;

  if (history && originalPushState) {
    history.pushState = function patchedPushState(...args) {
      const result = originalPushState.apply(history, args);
      capture();
      return result;
    };
  }
  if (history && originalReplaceState) {
    history.replaceState = function patchedReplaceState(...args) {
      const result = originalReplaceState.apply(history, args);
      capture();
      return result;
    };
  }

  target.addEventListener?.("popstate", capture);
  target.addEventListener?.("hashchange", capture);

  return () => {
    if (history && originalPushState) {
      history.pushState = originalPushState;
    }
    if (history && originalReplaceState) {
      history.replaceState = originalReplaceState;
    }
    target.removeEventListener?.("popstate", capture);
    target.removeEventListener?.("hashchange", capture);
  };
}
