/** Runs a task in browser idle time so lazy views are warm before they are needed. */
export function runWhenIdle(task: () => void, timeout = 2000): () => void {
  const scope = globalThis as typeof globalThis & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
    cancelIdleCallback?: (handle: number) => void;
  };

  if (typeof scope.requestIdleCallback === "function") {
    const handle = scope.requestIdleCallback(task, { timeout });
    return () => scope.cancelIdleCallback?.(handle);
  }

  const handle = setTimeout(task, timeout);
  return () => clearTimeout(handle);
}
