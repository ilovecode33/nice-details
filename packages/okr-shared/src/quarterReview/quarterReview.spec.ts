import { describe, expect, test } from "vitest";
import type { OKRState } from "../types";
import { applyQuarterReview, buildQuarterReview, nextQuarterLabel } from "./index";

const STATE: OKRState = {
  version: 2,
  objectives: [
    {
      id: "obj-1",
      title: "Ship mobile app",
      note: "Core daily flows",
      period: "2026 Q4",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
      keyResults: [
        {
          id: "kr-1",
          title: "Screens ready",
          description: "Verified at 375px",
          start: 0,
          target: 10,
          current: 6,
          weight: 5,
          step: 2,
        },
      ],
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-11-15T00:00:00.000Z",
    },
    {
      id: "obj-2",
      title: "Finish marathon",
      note: "",
      period: "2026 Q4",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
      keyResults: [{ id: "kr-2", title: "Distance", start: 0, target: 42, current: 42, weight: 5 }],
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-11-20T00:00:00.000Z",
    },
  ],
};

describe("quarterReview", () => {
  test("computes next quarter label across Q1–Q4 and handles non-quarter labels", () => {
    expect(nextQuarterLabel("2026 Q1")).toBe("2026 Q2");
    expect(nextQuarterLabel("2026 Q4")).toBe("2027 Q1");
    expect(nextQuarterLabel("custom")).toBe("custom");
  });

  test("builds quarter summary scores and rolls over selected objectives with reflection journal", () => {
    const summary = buildQuarterReview(STATE.objectives, "2026 Q4");
    expect(summary.nextPeriod).toBe("2027 Q1");
    expect(summary.nextStartDate).toBe("2027-01-01");
    expect(summary.nextEndDate).toBe("2027-03-31");
    expect(summary.completedCount).toBe(1);
    expect(summary.averageScore).toBe(0.8);

    let seq = 0;
    const result = applyQuarterReview(STATE, {
      period: "2026 Q4",
      reflectionTitle: "2026 Q4 Review",
      reflectionBody: "Good momentum on running; carrying mobile polish into Q1.",
      saveJournal: true,
      rolloverIds: ["obj-1"],
      now: "2026-12-31T12:00:00.000Z",
      createId: () => `id-${++seq}`,
    });

    expect(result.rolledOverCount).toBe(1);
    expect(result.journalCreated).toBe(true);
    expect(result.nextState.objectives).toHaveLength(3);
    const rolled = result.nextState.objectives[2];
    expect(rolled?.period).toBe("2027 Q1");
    expect(rolled?.startDate).toBe("2027-01-01");
    expect(rolled?.endDate).toBe("2027-03-31");
    expect(rolled?.keyResults[0]?.current).toBe(0);
    expect(rolled?.keyResults[0]?.step).toBe(2);

    expect(result.nextState.journals).toHaveLength(1);
    expect(result.nextState.journals?.[0]?.links).toEqual([
      { type: "objective", objectiveId: "obj-1" },
      { type: "objective", objectiveId: "obj-2" },
    ]);

    const empty = buildQuarterReview([], "2026 Q1");
    expect(empty.averageScore).toBe(0);

    const noJournal = applyQuarterReview(STATE, {
      period: "2026 Q4",
      saveJournal: false,
      rolloverIds: [],
      now: "2026-12-31T12:00:00.000Z",
    });
    expect(noJournal.journalCreated).toBe(false);
    expect(noJournal.rolledOverCount).toBe(0);
  });
});
