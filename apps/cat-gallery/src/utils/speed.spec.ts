import { describe, expect, it } from "vitest";
import { clampSpeed, parseStoredSpeed, SPEED_MAX, SPEED_MIN } from "./speed";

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

describe("parseStoredSpeed", () => {
  it("parses valid persisted values", () => {
    expect(parseStoredSpeed("2")).toBe(2);
    expect(parseStoredSpeed("0.5")).toBe(0.5);
  });

  it("falls back to the default for missing or garbage values", () => {
    expect(parseStoredSpeed(null)).toBe(1);
    expect(parseStoredSpeed("")).toBe(1);
    expect(parseStoredSpeed("fast")).toBe(1);
  });

  it("clamps out-of-range persisted values", () => {
    expect(parseStoredSpeed("0")).toBe(SPEED_MIN);
    expect(parseStoredSpeed("42")).toBe(SPEED_MAX);
  });
});
