import { render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useIdlePreload } from "./useIdlePreload";

function Host({ target, enabled = true }: { target: () => Promise<void>; enabled?: boolean }) {
  useIdlePreload([target], { enabled, respectSaveData: false });
  return null;
}

describe("useIdlePreload", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("schedules preloading on mount and cancels pending slices on unmount", () => {
    const cancelIdle = vi.fn();
    let queued: (() => void) | null = null;
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => {
      queued = cb;
      return 42;
    });
    vi.stubGlobal("cancelIdleCallback", cancelIdle);

    const target = vi.fn(async () => {});
    const { unmount } = render(<Host target={target} />);
    expect(queued).not.toBeNull();

    unmount();
    expect(cancelIdle).toHaveBeenCalledWith(42);
    expect(target).not.toHaveBeenCalled();
  });
});
