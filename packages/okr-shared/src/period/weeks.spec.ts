import { describe, expect, test } from "vitest";
import { isoWeekLabel } from "./weeks";

describe("isoWeekLabel", () => {
  test("formats standard ISO 8601 year-week labels", () => {
    expect(isoWeekLabel("2026-12-06")).toBe("2026-W49");
    expect(isoWeekLabel("2026-01-01")).toBe("2026-W01");
    expect(isoWeekLabel("2026-12-31")).toBe("2026-W53");
  });

  test("handles ISO year boundaries cleanly", () => {
    // 2025-12-29 is Monday of ISO week 1 of 2026.
    expect(isoWeekLabel("2025-12-29")).toBe("2026-W01");
    // 2027-01-01 is Friday of ISO week 53 of 2026.
    expect(isoWeekLabel("2027-01-01")).toBe("2026-W53");
  });

  test("returns empty string for invalid dates", () => {
    expect(isoWeekLabel("")).toBe("");
    expect(isoWeekLabel("not-a-date")).toBe("");
  });
});
