import { afterEach, describe, expect, test, vi } from "vitest";
import { runWhenIdle } from "./idle";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("runWhenIdle", () => {
  test("uses requestIdleCallback when the browser provides it", () => {
    const task = vi.fn(() => undefined);
    const callback = vi.fn(() => 7);
    const cancel = vi.fn(() => undefined);
    vi.stubGlobal("requestIdleCallback", callback);
    vi.stubGlobal("cancelIdleCallback", cancel);

    const stop = runWhenIdle(task, 500);
    expect(callback).toHaveBeenCalledWith(task, { timeout: 500 });

    stop();
    expect(cancel).toHaveBeenCalledWith(callback.mock.results[0]?.value);
    expect(task).not.toHaveBeenCalled();
  });

  test("falls back to a timeout and can be cancelled", () => {
    vi.useFakeTimers();
    const task = vi.fn(() => undefined);
    vi.stubGlobal("requestIdleCallback", undefined);

    const _stop = runWhenIdle(task, 100);
    vi.advanceTimersByTime(99);
    expect(task).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(task).toHaveBeenCalledTimes(1);

    const another = vi.fn(() => undefined);
    const cancel = runWhenIdle(another, 100);
    cancel();
    vi.advanceTimersByTime(200);
    expect(another).not.toHaveBeenCalled();
  });
});
