import { afterEach, describe, expect, jest, mock, test } from "bun:test";
import { runWhenIdle } from "./idle";

afterEach(() => {
  unstubAllGlobals();
  jest.useRealTimers();
});

describe("runWhenIdle", () => {
  test("uses requestIdleCallback when the browser provides it", () => {
    const task = mock(() => undefined);
    const callback = mock(() => 7);
    const cancel = mock(() => undefined);
    stubGlobal("requestIdleCallback", callback);
    stubGlobal("cancelIdleCallback", cancel);

    const stop = runWhenIdle(task, 500);
    expect(callback).toHaveBeenCalledWith(task, { timeout: 500 });

    stop();
    expect(cancel).toHaveBeenCalledWith(callback.mock.results[0]?.value);
    expect(task).not.toHaveBeenCalled();
  });

  test("falls back to a timeout and can be cancelled", () => {
    jest.useFakeTimers();
    const task = mock(() => undefined);
    stubGlobal("requestIdleCallback", undefined);

    const stop = runWhenIdle(task, 100);
    jest.advanceTimersByTime(99);
    expect(task).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(task).toHaveBeenCalledTimes(1);

    const another = mock(() => undefined);
    const cancel = runWhenIdle(another, 100);
    cancel();
    jest.advanceTimersByTime(200);
    expect(another).not.toHaveBeenCalled();
  });
});
