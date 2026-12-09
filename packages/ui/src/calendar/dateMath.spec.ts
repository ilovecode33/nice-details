import { describe, expect, test } from "vitest";
import {
  addDays,
  addMonths,
  buildMonthGrid,
  clampIsoDate,
  isOutOfRange,
  isSameDay,
  parseIsoDate,
  startOfMonth,
  toIsoDate,
} from "./dateMath";

describe("dateMath", () => {
  test("round-trips ISO dates and rejects malformed or impossible ones", () => {
    expect(toIsoDate(parseIsoDate("2025-03-09")!)).toBe("2025-03-09");
    expect(parseIsoDate("2024-02-29")).not.toBeNull();
    expect(parseIsoDate("2025-02-29")).toBeNull();
    expect(parseIsoDate("2025-13-01")).toBeNull();
    expect(parseIsoDate("2025-3-9")).toBeNull();
    expect(parseIsoDate("")).toBeNull();
    expect(parseIsoDate(undefined)).toBeNull();
  });

  test("adds days and clamps months to the last valid day", () => {
    expect(toIsoDate(addDays(parseIsoDate("2025-12-31")!, 1))).toBe("2026-01-01");
    expect(toIsoDate(addMonths(parseIsoDate("2025-01-31")!, 1))).toBe("2025-02-28");
    expect(toIsoDate(addMonths(parseIsoDate("2024-01-31")!, 1))).toBe("2024-02-29");
    expect(toIsoDate(addMonths(parseIsoDate("2025-01-15")!, -1))).toBe("2024-12-15");
    expect(toIsoDate(startOfMonth(parseIsoDate("2025-06-18")!))).toBe("2025-06-01");
  });

  test("compares calendar days regardless of time", () => {
    expect(isSameDay(new Date(2025, 0, 1, 1), new Date(2025, 0, 1, 23))).toBe(true);
    expect(isSameDay(new Date(2025, 0, 1), new Date(2025, 0, 2))).toBe(false);
  });

  test("builds a stable six-week grid starting on the requested weekday", () => {
    // March 2025 starts on a Saturday.
    const sunday = buildMonthGrid(parseIsoDate("2025-03-10")!, 0);
    expect(sunday).toHaveLength(6);
    expect(sunday.every((week) => week.length === 7)).toBe(true);
    expect(toIsoDate(sunday[0][0])).toBe("2025-02-23");
    expect(toIsoDate(sunday[0][6])).toBe("2025-03-01");

    const monday = buildMonthGrid(parseIsoDate("2025-03-10")!, 1);
    expect(toIsoDate(monday[0][0])).toBe("2025-02-24");
    expect(monday[0][0].getDay()).toBe(1);
  });

  test("detects and clamps out-of-range dates (inclusive bounds)", () => {
    expect(isOutOfRange("2025-01-01", "2025-01-02", "2025-01-31")).toBe(true);
    expect(isOutOfRange("2025-01-02", "2025-01-02", "2025-01-31")).toBe(false);
    expect(isOutOfRange("2025-01-31", "2025-01-02", "2025-01-31")).toBe(false);
    expect(isOutOfRange("2025-02-01", "2025-01-02", "2025-01-31")).toBe(true);
    expect(isOutOfRange("2025-02-01")).toBe(false);
    expect(clampIsoDate("2024-01-01", "2025-01-02", "2025-01-31")).toBe("2025-01-02");
    expect(clampIsoDate("2026-01-01", "2025-01-02", "2025-01-31")).toBe("2025-01-31");
    expect(clampIsoDate("2025-01-10", "2025-01-02", "2025-01-31")).toBe("2025-01-10");
  });
});
