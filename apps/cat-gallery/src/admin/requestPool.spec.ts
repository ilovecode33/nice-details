import { describe, expect, it } from "vitest";
import { createRequestPool } from "./requestPool";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Let queued microtasks (pool pump callbacks) run to completion. */
async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

describe("createRequestPool", () => {
  it("rejects non-positive concurrency", () => {
    expect(() => createRequestPool(0)).toThrow(RangeError);
    expect(() => createRequestPool(-1)).toThrow(RangeError);
    expect(() => createRequestPool(1.5)).toThrow(RangeError);
  });

  it("runs at most maxConcurrent tasks at once and reports counts", async () => {
    const pool = createRequestPool(2);
    const gates = [deferred<string>(), deferred<string>(), deferred<string>(), deferred<string>()];
    const running: number[] = [];
    const tasks = gates.map((gate, i) =>
      pool.submit(async () => {
        running.push(i);
        return gate.promise;
      }),
    );

    await flush();
    expect(running).toEqual([0, 1]);
    expect(pool.activeCount).toBe(2);
    expect(pool.pendingCount).toBe(2);

    gates[0].resolve("a");
    await flush();
    expect(running).toEqual([0, 1, 2]);
    expect(pool.activeCount).toBe(2);
    expect(pool.pendingCount).toBe(1);
    await expect(tasks[0]).resolves.toBe("a");

    gates[1].resolve("b");
    gates[2].resolve("c");
    gates[3].resolve("d");
    await expect(Promise.all(tasks)).resolves.toEqual(["a", "b", "c", "d"]);
    expect(pool.activeCount).toBe(0);
    expect(pool.pendingCount).toBe(0);
  });

  it("starts queued tasks in submission order (FIFO)", async () => {
    const pool = createRequestPool(1);
    const order: number[] = [];
    const gates = [deferred<void>(), deferred<void>(), deferred<void>()];
    const tasks = gates.map((gate, i) =>
      pool.submit(async () => {
        order.push(i);
        await gate.promise;
      }),
    );

    await flush();
    expect(order).toEqual([0]);
    gates[0].resolve();
    await flush();
    expect(order).toEqual([0, 1]);
    gates[1].resolve();
    await flush();
    expect(order).toEqual([0, 1, 2]);
    gates[2].resolve();
    await Promise.all(tasks);
  });

  it("isolates failures: a rejecting task does not block later tasks", async () => {
    const pool = createRequestPool(1);
    const failing = pool.submit(async () => {
      throw new Error("boom");
    });
    const succeeding = pool.submit(async () => "ok");

    await expect(failing).rejects.toThrow("boom");
    await expect(succeeding).resolves.toBe("ok");
  });
});
