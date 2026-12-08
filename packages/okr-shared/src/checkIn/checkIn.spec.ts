import { describe, expect, test } from "vitest";
import { appendKeyResultCheckIn, evaluatePace, mergeKeyResultCheckIns } from "./index";

describe("appendKeyResultCheckIn", () => {
  test("coalesces same-day updates, preserves confidence, sorts, and caps length", () => {
    const first = appendKeyResultCheckIn(undefined, {
      at: "2026-10-05T08:00:00.000Z",
      value: 10,
      confidence: "on_track",
    });
    expect(first).toEqual([{ at: "2026-10-05T08:00:00.000Z", value: 10, confidence: "on_track" }]);

    const sameDay = appendKeyResultCheckIn(first, {
      at: "2026-10-05T14:00:00.000Z",
      value: 20,
    });
    expect(sameDay).toEqual([
      { at: "2026-10-05T14:00:00.000Z", value: 20, confidence: "on_track" },
    ]);

    const sameDayConfidenceOverride = appendKeyResultCheckIn(sameDay, {
      at: "2026-10-05T16:00:00.000Z",
      value: 25,
      confidence: "at_risk",
    });
    expect(sameDayConfidenceOverride).toEqual([
      { at: "2026-10-05T16:00:00.000Z", value: 25, confidence: "at_risk" },
    ]);

    const capped = appendKeyResultCheckIn(
      [
        { at: "2026-10-01T00:00:00.000Z", value: 1 },
        { at: "2026-10-02T00:00:00.000Z", value: 2 },
      ],
      { at: "2026-10-03T00:00:00.000Z", value: 3 },
      2,
    );
    expect(capped.map((item) => item.value)).toEqual([2, 3]);
  });
});

describe("mergeKeyResultCheckIns", () => {
  test("returns undefined when both inputs are empty and merges newer per-day points", () => {
    expect(mergeKeyResultCheckIns(undefined, undefined)).toBeUndefined();
    const merged = mergeKeyResultCheckIns(
      [
        { at: "2026-10-01T08:00:00.000Z", value: 10 },
        { at: "2026-10-02T12:00:00.000Z", value: 30 },
      ],
      [
        { at: "2026-10-01T15:00:00.000Z", value: 15, confidence: "on_track" },
        { at: "2026-10-03T09:00:00.000Z", value: 45 },
      ],
      2,
    );
    expect(merged).toEqual([
      { at: "2026-10-02T12:00:00.000Z", value: 30 },
      { at: "2026-10-03T09:00:00.000Z", value: 45 },
    ]);
  });
});

describe("evaluatePace", () => {
  test("classifies completed, upcoming, ended, ahead, on_track, behind, and at_risk", () => {
    expect(evaluatePace(1, { status: "active", percent: 50, daysLeft: 10 }).status).toBe(
      "completed",
    );
    expect(evaluatePace(0, { status: "upcoming", percent: 0, daysLeft: 5 }).status).toBe(
      "not_started",
    );
    expect(evaluatePace(0.7, { status: "ended", percent: 100, daysLeft: 0 }).status).toBe(
      "at_risk",
    );
    expect(evaluatePace(0.7, { status: "active", percent: 50, daysLeft: 10 })).toEqual({
      status: "ahead",
      deltaPercent: 20,
    });
    expect(evaluatePace(0.45, { status: "active", percent: 50, daysLeft: 10 })).toEqual({
      status: "on_track",
      deltaPercent: -5,
    });
    expect(evaluatePace(0.3, { status: "active", percent: 50, daysLeft: 10 })).toEqual({
      status: "behind",
      deltaPercent: -20,
    });
    expect(evaluatePace(0.1, { status: "active", percent: 60, daysLeft: 10 })).toEqual({
      status: "at_risk",
      deltaPercent: -50,
    });
  });
});
