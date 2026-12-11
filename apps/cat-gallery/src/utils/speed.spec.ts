import { describe, expect, it } from "vitest";
import { clampSpeed, SPEED_MAX, SPEED_MIN } from "./speed";

describe("clampSpeed", () => {
  it("keeps in-range step values unchanged", () => {
    expect(clampSpeed(1)).toBe(1);
    expect(clampSpeed(1.5)).toBe(1.5);
    expect(clampSpeed(0.25)).toBe(SPEED_MIN);
    expect(clampSpeed(3)).toBe(SPEED_MAX);
  });

  it("snaps to whole steps and clamps to the range", () => {
    expect(clampSpeed(1.1)).toBe(1);
    expect(clampSpeed(1.13)).toBe(1.25);
    expect(clampSpeed(0)).toBe(SPEED_MIN);
    expect(clampSpeed(99)).toBe(SPEED_MAX);
  });

  it("falls back to the default for non-finite values", () => {
    expect(clampSpeed(Number.NaN)).toBe(1);
    expect(clampSpeed(Number.POSITIVE_INFINITY)).toBe(1);
  });
});
