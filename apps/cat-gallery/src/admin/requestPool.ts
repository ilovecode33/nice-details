/**
 * Concurrency-limited FIFO task pool for admin upload requests.
 *
 * The upload pipeline has two stages with different parallelism limits:
 * decoding/encoding is serialized (a decoded full-size bitmap costs
 * ~100 MB, so at most one decode runs at a time), while the network
 * requests themselves run through a small pool — variant uploads for
 * new photos must not wait behind a multi-MB original attach, and a
 * burst of picked files must not open unbounded parallel uploads.
 * Each submitted task's promise settles independently: one failure
 * neither cancels queued tasks nor blocks the pool.
 */
export interface RequestPool {
  /** Run `task` as soon as a slot is free, in submission order. */
  submit<T>(task: () => Promise<T>): Promise<T>;
  /** Number of currently running tasks. */
  readonly activeCount: number;
  /** Number of tasks waiting for a free slot. */
  readonly pendingCount: number;
}

interface QueuedTask {
  run: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
}

export function createRequestPool(maxConcurrent: number): RequestPool {
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1) {
    throw new RangeError(`maxConcurrent must be a positive integer, got ${maxConcurrent}`);
  }

  let active = 0;
  const queue: QueuedTask[] = [];

  const pump = (): void => {
    while (active < maxConcurrent && queue.length > 0) {
      const next = queue.shift() as QueuedTask;
      active += 1;
      next
        .run()
        .then(next.resolve, next.reject)
        .finally(() => {
          active -= 1;
          pump();
        });
    }
  };

  return {
    submit<T>(task: () => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        queue.push({
          run: task as () => Promise<unknown>,
          resolve: resolve as (value: unknown) => void,
          reject,
        });
        pump();
      });
    },
    get activeCount(): number {
      return active;
    },
    get pendingCount(): number {
      return queue.length;
    },
  };
}
