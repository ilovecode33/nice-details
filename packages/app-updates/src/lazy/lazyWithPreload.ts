import { lazy, type ComponentType } from "react";
import type { PreloadableLazyComponent } from "./types";

/**
 * Wraps `React.lazy` with deduplicated `.preload()` and `.isLoaded()` helpers.
 * Supports both default exports and named exports via an optional `pick`
 * selector; failed loads clear the cache so a subsequent retry can succeed.
 */
export function lazyWithPreload<P>(
  loader: () => Promise<{ default: ComponentType<P> }>,
): PreloadableLazyComponent<P>;
export function lazyWithPreload<M, P>(
  loader: () => Promise<M>,
  pick: (module: M) => ComponentType<P>,
): PreloadableLazyComponent<P>;
export function lazyWithPreload<M, P>(
  loader: () => Promise<M>,
  pick?: (module: M) => ComponentType<P>,
): PreloadableLazyComponent<P> {
  let pending: Promise<{ default: ComponentType<P> }> | null = null;
  let loaded = false;

  const load = (): Promise<{ default: ComponentType<P> }> => {
    if (!pending) {
      pending = Promise.resolve()
        .then(loader)
        .then((module) => {
          const component = pick
            ? pick(module)
            : (module as unknown as { default: ComponentType<P> }).default;
          loaded = true;
          return { default: component };
        })
        .catch((error: unknown) => {
          // Clear on failure so an offline hiccup does not permanently poison the chunk.
          pending = null;
          throw error;
        });
    }
    return pending;
  };

  const Component = lazy(load) as PreloadableLazyComponent<P>;
  Component.preload = () => load().then(() => undefined);
  Component.isLoaded = () => loaded;
  return Component;
}
