import { useEffect, useRef } from "react";
import { scheduleIdlePreload } from "./idlePreload";
import type { IdlePreloadOptions, PreloadTarget } from "./types";

/**
 * Schedules background idle preloading for a list of lazy components or loader
 * callbacks, cancelling any unstarted slices if the host unmounts or `key` changes.
 */
export function useIdlePreload(
  targets: readonly PreloadTarget[],
  options: IdlePreloadOptions & { key?: string } = {},
): void {
  const { concurrency, timeout, respectSaveData, enabled = true, key } = options;
  const targetsRef = useRef(targets);
  targetsRef.current = targets;

  useEffect(() => {
    if (!enabled) return;
    const handle = scheduleIdlePreload(targetsRef.current, {
      concurrency,
      timeout,
      respectSaveData,
      enabled,
    });
    return handle.cancel;
  }, [concurrency, timeout, respectSaveData, enabled, key]);
}
