import { describe, expect, test } from "vitest";
import {
  EMPTY_DATE_RANGE,
  formatDateRange,
  isDateInRange,
  normalizeRange,
  rangesEqual,
  resolvePresetRange,
} from "./range";

describe("calendar range helpers", () => {
  test("normalizeRange orders dates ascending and handles empty values", () => {
    expect(normalizeRange("", "")).toEqual(EMPTY_DATE_RANGE);
    expect(normalizeRange("2026-04-10", "2026-04-02")).toEqual({
      start: "2026-04-02",
      end: "2026-04-10",
    });
    expect(normalizeRange("2026-04-05", "")).toEqual({
      start: "2026-04-05",
      end: "2026-04-05",
    });
  });

  test("resolves future and past week/month presets inclusively", () => {
    const anchor = new Date(2026, 3, 1); // 2026-04-01
    expect(resolvePresetRange({ label: "1 week", days: 7 }, anchor)).toEqual({
      start: "2026-04-01",
      end: "2026-04-07",
    });
    expect(resolvePresetRange({ label: "1 month", months: 1 }, anchor)).toEqual({
      start: "2026-04-01",
      end: "2026-04-30",
    });
    expect(resolvePresetRange({ label: "2 months", months: 2 }, anchor)).toEqual({
      start: "2026-04-01",
      end: "2026-05-31",
    });
    expect(resolvePresetRange({ label: "3 months", months: 3 }, anchor)).toEqual({
      start: "2026-04-01",
      end: "2026-06-30",
    });
    expect(
      resolvePresetRange(
        { label: "Last 7 days", days: 7, direction: "past" },
        new Date(2026, 3, 7),
      ),
    ).toEqual({
      start: "2026-04-01",
      end: "2026-04-07",
    });
    expect(
      resolvePresetRange(
        { label: "Last month", months: 1, direction: "past" },
        new Date(2026, 3, 30),
      ),
    ).toEqual({
      start: "2026-03-31",
      end: "2026-04-30",
    });
  });

  test("supports custom resolvers and clamps presets to min/max bounds", () => {
    const anchor = new Date(2026, 3, 1);
    expect(
      resolvePresetRange(
        { label: "3 months", months: 3 },
        anchor,
        "future",
        "2026-04-05",
        "2026-05-15",
      ),
    ).toEqual({ start: "2026-04-05", end: "2026-05-15" });

    expect(
      resolvePresetRange(
        {
          label: "Q2",
          resolve: () => ({ start: "2026-04-01", end: "2026-06-30" }),
        },
        anchor,
      ),
    ).toEqual({ start: "2026-04-01", end: "2026-06-30" });
  });

  test("checks membership, equality, and formats ranges", () => {
    const range = { start: "2026-04-01", end: "2026-04-07" };
    expect(rangesEqual(range, { start: "2026-04-01", end: "2026-04-07" })).toBe(true);
    expect(isDateInRange("2026-04-04", range)).toBe(true);
    expect(isDateInRange("2026-04-08", range)).toBe(false);
    expect(formatDateRange("en", EMPTY_DATE_RANGE)).toBe("");
    expect(formatDateRange("en", range)).toContain("–");
    expect(formatDateRange("en", { start: "2026-04-01", end: "2026-04-01" })).not.toContain("–");
    expect(formatDateRange("en", { start: "2026-04-01", end: "" })).toContain("…");
  });
});
