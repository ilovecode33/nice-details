import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useInstallPrompt } from "./useInstallPrompt";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useInstallPrompt", () => {
  test("tracks beforeinstallprompt, invokes prompt(), and resets on appinstalled", async () => {
    const mediaListeners = new Set<() => void>();
    let standaloneMatches = false;
    window.matchMedia = vi.fn(
      () =>
        ({
          get matches() {
            return standaloneMatches;
          },
          addEventListener: (_type: string, cb: () => void) => mediaListeners.add(cb),
          removeEventListener: (_type: string, cb: () => void) => mediaListeners.delete(cb),
        }) as unknown as MediaQueryList,
    );

    const { result, unmount } = renderHook(() => useInstallPrompt());
    expect(result.current.installed).toBe(false);
    expect(result.current.canPrompt).toBe(false);

    // Calling prompt() before deferred event arrives is a safe no-op.
    await act(async () => {
      await result.current.prompt();
    });

    const promptMock = vi.fn(async () => undefined);
    const promptEvent = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
    };
    promptEvent.prompt = promptMock;
    promptEvent.userChoice = Promise.resolve({ outcome: "accepted", platform: "web" });

    act(() => {
      window.dispatchEvent(promptEvent);
    });
    expect(promptEvent.defaultPrevented).toBe(true);
    expect(result.current.canPrompt).toBe(true);

    await act(async () => {
      await result.current.prompt();
    });
    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(result.current.canPrompt).toBe(false);

    act(() => {
      standaloneMatches = true;
      for (const cb of mediaListeners) cb();
    });
    expect(result.current.installed).toBe(true);

    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(result.current.installed).toBe(true);

    unmount();
    expect(mediaListeners.size).toBe(0);
  });
});
