import { afterEach, describe, expect, test, vi } from "vitest";
import {
  dockScrollDurationMs,
  durationMs,
  measureDock,
  morphDurationMs,
  morphEasing,
  prefersReducedMotion,
} from "./geometry";

afterEach(() => {
  document.documentElement.style.removeProperty("--morph-dur");
  document.documentElement.style.removeProperty("--dock-scroll-dur");
  document.documentElement.style.removeProperty("--morph-ease");
  vi.restoreAllMocks();
});

describe("dock geometry helpers", () => {
  test("parses CSS duration tokens in seconds and milliseconds with fallbacks", () => {
    document.documentElement.style.setProperty("--morph-dur", "0.28s");
    document.documentElement.style.setProperty("--dock-scroll-dur", "180ms");
    expect(morphDurationMs()).toBeCloseTo(280, 1);
    expect(dockScrollDurationMs()).toBe(180);
    expect(durationMs("--unset-token", 320)).toBe(320);

    document.documentElement.style.setProperty("--morph-ease", "ease-out");
    expect(morphEasing()).toBe("ease-out");
  });

  test("measures bar left/width paired with dock height and checks reduced motion", () => {
    const bar = document.createElement("div");
    const dock = document.createElement("div");
    vi.spyOn(bar, "getBoundingClientRect").mockReturnValue({
      left: 24,
      width: 280,
      height: 60,
      top: 0,
      right: 304,
      bottom: 60,
      x: 24,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(dock, "getBoundingClientRect").mockReturnValue({
      left: 28,
      width: 272,
      height: 52,
      top: 4,
      right: 300,
      bottom: 56,
      x: 28,
      y: 4,
      toJSON: () => ({}),
    });

    expect(measureDock(bar, dock)).toEqual({ left: 24, width: 280, height: 52 });
    expect(typeof prefersReducedMotion()).toBe("boolean");
  });
});
