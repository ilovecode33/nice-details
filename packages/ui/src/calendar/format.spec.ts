import { describe, expect, test } from "vitest";
import { firstDayOfWeek, formatMonthTitle, weekdayLabels } from "./format";

describe("calendar format", () => {
  test("orders weekday labels from the requested first day", () => {
    const sundayFirst = weekdayLabels("en", 0);
    expect(sundayFirst).toHaveLength(7);
    expect(sundayFirst[0].long).toBe("Sunday");
    expect(weekdayLabels("en", 1)[0].long).toBe("Monday");
    expect(weekdayLabels("en", 1)[6].long).toBe("Sunday");
  });

  test("localises month titles", () => {
    expect(formatMonthTitle("en", new Date(2025, 2, 1))).toBe("March 2025");
    expect(formatMonthTitle("de", new Date(2025, 2, 1))).toBe("März 2025");
  });

  test("returns a valid weekday index and survives invalid locales", () => {
    const first = firstDayOfWeek("en");
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThanOrEqual(6);
    expect(firstDayOfWeek("not a locale!!")).toBe(0);
  });
});
