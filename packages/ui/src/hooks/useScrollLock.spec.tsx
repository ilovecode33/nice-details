import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { useScrollLock } from "./useScrollLock";

function LockHarness({ locked }: { locked: boolean }) {
  useScrollLock(locked);
  return null;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useScrollLock", () => {
  test("locks root/body overflow while mounted and restores scroll offset on unlock", () => {
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Object.defineProperty(window, "scrollY", { value: 120, configurable: true });
    document.body.style.overflow = "auto";

    const { rerender, unmount } = render(<LockHarness locked />);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.top).toBe("-120px");

    rerender(<LockHarness locked={false} />);
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("auto");
    expect(document.body.style.position).toBe("");
    expect(scrollToSpy).toHaveBeenCalledWith(0, 120);

    unmount();
  });
});
