import { runWhenIdle } from "../idle";
import { shouldDeferIdlePreload } from "./network";
import type { IdlePreloadHandle, IdlePreloadOptions, PreloadTarget } from "./types";

function isTargetLoaded(target: PreloadTarget): boolean {
  return typeof target !== "function" && target.isLoaded();
}

function invokeTarget(target: PreloadTarget): Promise<unknown> {
  try {
    const result = typeof target === "function" ? target() : target.preload();
    return Promise.resolve(result);
  } catch (error) {
    return Promise.reject(error);
  }
}

/**
 * Warms lazy chunks and data queries across browser idle slices in bounded
 * batches so initial render stays lean while follow-up routes open without a
 * loading flash. Respects Save-Data / 2G links by default and isolates errors.
 */
export function scheduleIdlePreload(
  targets: readonly PreloadTarget[],
  options: IdlePreloadOptions = {},
): IdlePreloadHandle {
  const { concurrency = 2, timeout = 2000, respectSaveData = true, enabled = true } = options;
  const queue = targets.filter((target) => !isTargetLoaded(target));

  if (!enabled || queue.length === 0 || (respectSaveData && shouldDeferIdlePreload())) {
    return { cancel: () => {}, done: Promise.resolve() };
  }

  const batchSize = Math.max(1, Math.floor(concurrency));
  let cursor = 0;
  let cancelled = false;
  let cancelIdle: (() => void) | null = null;
  let finish!: () => void;
  const done = new Promise<void>((resolve) => {
    finish = resolve;
  });

  const scheduleNext = () => {
    if (cancelled || cursor >= queue.length) {
      cancelIdle = null;
      finish();
      return;
    }

    cancelIdle = runWhenIdle(() => {
      cancelIdle = null;
      if (cancelled) {
        finish();
        return;
      }

      const batch: PreloadTarget[] = [];
      while (cursor < queue.length && batch.length < batchSize) {
        const next = queue[cursor++];
        if (!isTargetLoaded(next)) batch.push(next);
      }

      if (batch.length === 0) {
        scheduleNext();
        return;
      }

      void Promise.allSettled(batch.map(invokeTarget)).then(() => {
        scheduleNext();
      });
    }, timeout);
  };

  scheduleNext();

  return {
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      cancelIdle?.();
      cancelIdle = null;
      finish();
    },
    done,
  };
}
