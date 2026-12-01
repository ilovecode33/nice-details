import { afterEach, describe, expect, jest, test } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { useToast } from "./useToast";

afterEach(() => {
  jest.useRealTimers();
});

describe("useToast", () => {
  test("shows a message, hides it after the duration, then clears it", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    expect(result.current.toast).toBeNull();
    expect(result.current.visible).toBe(false);

    act(() => result.current.show("Progress saved", "success"));
    expect(result.current.visible).toBe(true);
    expect(result.current.toast).toMatchObject({
      message: "Progress saved",
      tone: "success",
      count: 1,
    });

    act(() => jest.advanceTimersByTime(999));
    expect(result.current.visible).toBe(true);

    act(() => jest.advanceTimersByTime(1));
    // The toast stays mounted while it animates out; the host clears it after.
    expect(result.current.visible).toBe(false);
    expect(result.current.toast?.message).toBe("Progress saved");

    act(() => result.current.handleExited());
    expect(result.current.toast).toBeNull();
  });

  test("merges an identical message into the toast already on screen", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show("Objective saved"));
    const first = result.current.toast?.id;
    act(() => jest.advanceTimersByTime(800));
    act(() => result.current.show("Objective saved"));

    // Same toast: no second element, the repeat is counted, countdown restarted.
    expect(result.current.toast?.id).toBe(first);
    expect(result.current.toast?.count).toBe(2);
    expect(result.current.visible).toBe(true);

    act(() => jest.advanceTimersByTime(800));
    expect(result.current.visible).toBe(true);

    act(() => jest.advanceTimersByTime(200));
    expect(result.current.visible).toBe(false);
  });

  test("swaps a different message only after the current toast leaves", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show("Progress saved"));
    const first = result.current.toast?.id;
    act(() => result.current.show("Objective saved"));

    // The first toast is leaving; the replacement waits for the exit animation.
    expect(result.current.visible).toBe(false);
    expect(result.current.toast?.message).toBe("Progress saved");

    act(() => result.current.handleExited());
    expect(result.current.visible).toBe(true);
    expect(result.current.toast?.message).toBe("Objective saved");
    expect(result.current.toast?.id).not.toBe(first);
  });

  test("keeps only the newest message that arrives while one is leaving", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show("Progress saved"));
    act(() => result.current.show("Objective saved"));
    act(() => result.current.show("Name saved"));

    act(() => result.current.handleExited());
    expect(result.current.toast?.message).toBe("Name saved");
    expect(result.current.toast?.count).toBe(1);
    expect(result.current.visible).toBe(true);
  });

  test("counts a repeat that is queued while the current toast leaves", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show("Progress saved"));
    act(() => result.current.show("Objective saved"));
    act(() => result.current.show("Objective saved"));

    act(() => result.current.handleExited());
    expect(result.current.toast?.message).toBe("Objective saved");
    expect(result.current.toast?.count).toBe(2);
  });

  test("brings a fading toast back when the same message repeats", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show("Progress saved"));
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.visible).toBe(false);

    act(() => result.current.show("Progress saved"));
    expect(result.current.visible).toBe(true);
    expect(result.current.toast?.count).toBe(2);
  });

  test("clears the toast after a dismiss and exit", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show("Progress saved"));
    act(() => result.current.dismiss());
    expect(result.current.visible).toBe(false);

    act(() => result.current.handleExited());
    expect(result.current.toast).toBeNull();

    act(() => result.current.show("Name saved"));
    expect(result.current.visible).toBe(true);
    expect(result.current.toast?.message).toBe("Name saved");
    expect(result.current.toast?.count).toBe(1);
  });
});
