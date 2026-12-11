import { afterEach, describe, expect, it, vi } from "vitest";
import { enterFullscreen, exitFullscreen, isFullscreen } from "./fullscreen";

interface WebkitDoc extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

const setFullscreenElement = (value: Element | null) => {
  Object.defineProperty(document, "fullscreenElement", {
    configurable: true,
    get: () => value,
  });
};

afterEach(() => {
  setFullscreenElement(null);
  (document as WebkitDoc).webkitFullscreenElement = null;
  vi.restoreAllMocks();
});

describe("isFullscreen", () => {
  it("reports the standard element", () => {
    setFullscreenElement(document.documentElement);
    expect(isFullscreen()).toBe(true);
  });

  it("falls back to the webkit element", () => {
    setFullscreenElement(null);
    (document as WebkitDoc).webkitFullscreenElement = document.documentElement;
    expect(isFullscreen()).toBe(true);
  });

  it("is false when nothing is fullscreen", () => {
    setFullscreenElement(null);
    expect(isFullscreen()).toBe(false);
  });
});

describe("enterFullscreen", () => {
  it("requests fullscreen with hidden navigation UI", async () => {
    setFullscreenElement(null);
    const request = vi.fn(async () => undefined);
    document.documentElement.requestFullscreen = request as never;
    await enterFullscreen();
    expect(request).toHaveBeenCalledWith({ navigationUI: "hide" });
  });

  it("is a no-op when already fullscreen", async () => {
    setFullscreenElement(document.documentElement);
    const request = vi.fn(async () => undefined);
    document.documentElement.requestFullscreen = request as never;
    await enterFullscreen();
    expect(request).not.toHaveBeenCalled();
  });

  it("uses the webkit fallback when the standard API is absent", async () => {
    setFullscreenElement(null);
    const element = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const original = element.requestFullscreen;
    element.requestFullscreen = undefined as never;
    const webkit = vi.fn(async () => undefined);
    element.webkitRequestFullscreen = webkit;
    await enterFullscreen();
    expect(webkit).toHaveBeenCalledOnce();
    element.requestFullscreen = original;
  });

  it("swallows a rejected request", async () => {
    setFullscreenElement(null);
    document.documentElement.requestFullscreen = vi.fn(async () => {
      throw new Error("blocked");
    }) as never;
    await expect(enterFullscreen()).resolves.toBeUndefined();
  });
});

describe("exitFullscreen", () => {
  it("exits via the standard API", async () => {
    setFullscreenElement(document.documentElement);
    const exit = vi.fn(async () => undefined);
    document.exitFullscreen = exit as never;
    await exitFullscreen();
    expect(exit).toHaveBeenCalledOnce();
  });

  it("uses the webkit fallback", async () => {
    setFullscreenElement(null);
    const doc = document as WebkitDoc;
    doc.webkitFullscreenElement = document.documentElement;
    const exit = vi.fn(async () => undefined);
    doc.webkitExitFullscreen = exit;
    await exitFullscreen();
    expect(exit).toHaveBeenCalledOnce();
  });
});
