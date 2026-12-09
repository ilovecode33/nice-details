import type { ComponentType, LazyExoticComponent } from "react";

/** Resource that can be eagerly warmed before it is rendered. */
export interface Preloadable {
  preload: () => Promise<void>;
  isLoaded: () => boolean;
}

/** A `React.lazy` component extended with deduplicated `preload` and `isLoaded` helpers. */
export type PreloadableLazyComponent<P> = LazyExoticComponent<ComponentType<P>> & Preloadable;

/** Anything the idle preloader can warm: a preloadable component or a loader callback. */
export type PreloadTarget = Preloadable | (() => Promise<unknown> | void);

export interface IdlePreloadOptions {
  /** Maximum number of targets fetched per idle slice. Defaults to `2`. */
  concurrency?: number;
  /** Idle callback timeout / fallback delay in milliseconds. Defaults to `2000`. */
  timeout?: number;
  /** Skip background preloading on Save-Data or 2G connections. Defaults to `true`. */
  respectSaveData?: boolean;
  /** Toggle preloading without conditionally calling hooks. Defaults to `true`. */
  enabled?: boolean;
}

export interface IdlePreloadHandle {
  /** Cancels any queued idle slices that have not started yet. */
  cancel: () => void;
  /** Resolves once all targets settle or the schedule is cancelled. */
  done: Promise<void>;
}

export interface ViewportRevealOptions {
  /** IntersectionObserver rootMargin so chunks mount just before entering view. Defaults to `"600px"`. */
  rootMargin?: string;
  /** Start already revealed (e.g. when restoring a deep scroll offset). Defaults to `false`. */
  initialVisible?: boolean;
}
