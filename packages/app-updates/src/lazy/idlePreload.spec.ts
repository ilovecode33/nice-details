import { afterEach, describe, expect, test, vi } from "vitest";
import { scheduleIdlePreload } from "./idlePreload";
import { shouldDeferIdlePreload } from "./network";

describe("scheduleIdlePreload", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("paces targets in bounded batches across idle slices and isolates failures", async () => {
    const idleCallbacks: Array<() => void> = [];
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => {
      idleCallbacks.push(cb);
      return idleCallbacks.length;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    const order: string[] = [];
    const t1 = vi.fn(async () => {
      order.push("t1");
    });
    const t2 = vi.fn(async () => {
      order.push("t2");
      throw new Error("boom");
    });
    const t3 = {
      preload: vi.fn(async () => {
        order.push("t3");
      }),
      isLoaded: () => false,
    };
    const alreadyLoaded = {
      preload: vi.fn(async () => {
        order.push("skip");
      }),
      isLoaded: () => true,
    };

    const handle = scheduleIdlePreload([t1, t2, alreadyLoaded, t3], {
      concurrency: 2,
      respectSaveData: false,
    });

    // First idle slice runs batch 1 (t1, t2) without starting t3 yet.
    expect(idleCallbacks).toHaveLength(1);
    idleCallbacks.shift()!();
    await Promise.resolve();
    await Promise.resolve();

    expect(order).toEqual(["t1", "t2"]);
    expect(t3.preload).not.toHaveBeenCalled();
    expect(alreadyLoaded.preload).not.toHaveBeenCalled();

    // Second idle slice runs batch 2 (t3) even though t2 rejected.
    expect(idleCallbacks).toHaveLength(1);
    idleCallbacks.shift()!();
    await handle.done;

    expect(order).toEqual(["t1", "t2", "t3"]);
  });

  test("cancels queued idle slices cleanly", async () => {
    const cancelIdle = vi.fn();
    vi.stubGlobal("requestIdleCallback", () => 99);
    vi.stubGlobal("cancelIdleCallback", cancelIdle);

    const loader = vi.fn();
    const handle = scheduleIdlePreload([loader], { respectSaveData: false });
    handle.cancel();
    await handle.done;

    expect(cancelIdle).toHaveBeenCalledWith(99);
    expect(loader).not.toHaveBeenCalled();
  });

  test("defers background preloading on Save-Data or 2G connections", async () => {
    vi.stubGlobal("navigator", { connection: { saveData: true, effectiveType: "4g" } });
    expect(shouldDeferIdlePreload()).toBe(true);

    const loader = vi.fn();
    const handle = scheduleIdlePreload([loader]);
    await handle.done;
    expect(loader).not.toHaveBeenCalled();

    vi.stubGlobal("navigator", { connection: { saveData: false, effectiveType: "2g" } });
    expect(shouldDeferIdlePreload()).toBe(true);

    vi.stubGlobal("navigator", { connection: { saveData: false, effectiveType: "4g" } });
    expect(shouldDeferIdlePreload()).toBe(false);
  });

  test("handles synchronous throws, late cancellation, and mid-flight loaded targets", async () => {
    const callbacks: Array<() => void> = [];
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => {
      callbacks.push(cb);
      return callbacks.length;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    let dynamicLoaded = false;
    const syncThrow = vi.fn(() => {
      throw new Error("sync failure");
    });
    const becomesLoaded = {
      preload: vi.fn(async () => {}),
      isLoaded: () => dynamicLoaded,
    };

    const h1 = scheduleIdlePreload([syncThrow, becomesLoaded], {
      concurrency: 1,
      respectSaveData: false,
    });
    dynamicLoaded = true;
    callbacks.shift()!();
    await Promise.resolve();
    await Promise.resolve();
    callbacks.shift()!();
    await h1.done;

    expect(syncThrow).toHaveBeenCalledTimes(1);
    expect(becomesLoaded.preload).not.toHaveBeenCalled();

    const h2 = scheduleIdlePreload([vi.fn(() => {})], { respectSaveData: false });
    const staleCb = callbacks.shift()!;
    h2.cancel();
    h2.cancel();
    staleCb();
    await h2.done;
  });
});
