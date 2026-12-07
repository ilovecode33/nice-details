import { describe, expect, test } from "vitest";
import type { Objective } from "../types";
import { formatActiveOkrsPrompt, selectActiveObjectives } from "./formatActiveOkrs";

function makeObjective(overrides: Partial<Objective>): Objective {
  return {
    id: "obj-1",
    title: "Improve reliability",
    note: "",
    period: "2026 Q4",
    startDate: "2026-10-01",
    endDate: "2026-12-31",
    keyResults: [],
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("selectActiveObjectives", () => {
  test("filters to active objectives on `now` and sorts by fewest days left", () => {
    const ended = makeObjective({ id: "ended", startDate: "2026-07-01", endDate: "2026-09-30" });
    const upcoming = makeObjective({
      id: "upcoming",
      startDate: "2027-01-01",
      endDate: "2027-03-31",
    });
    const later = makeObjective({
      id: "later",
      title: "Later active",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
    });
    const sooner = makeObjective({
      id: "sooner",
      title: "Sooner active",
      startDate: "2026-11-01",
      endDate: "2026-12-10",
    });

    const selected = selectActiveObjectives([ended, later, upcoming, sooner], "2026-12-04");
    expect(selected.map((item) => item.objective.id)).toEqual(["sooner", "later"]);
    expect(selected[0]?.timing.daysLeft).toBe(6);
  });
});

describe("formatActiveOkrsPrompt", () => {
  test("returns an empty string when no objective is active", () => {
    const ended = makeObjective({ startDate: "2026-01-01", endDate: "2026-03-31" });
    expect(formatActiveOkrsPrompt([ended], { now: "2026-12-04" })).toBe("");
  });

  test("formats active objectives, key results, owner, and review questions", () => {
    const active = makeObjective({
      title: "Ship mobile experience",
      note: "Focus on core daily flows first.",
      keyResults: [
        {
          id: "kr-1",
          title: "Core screens ready",
          description: "Verified at 375px",
          start: 0,
          target: 10,
          current: 7,
          weight: 5,
        },
        {
          id: "kr-2",
          title: "Lighthouse score",
          start: 70,
          target: 90,
          current: 80,
          weight: 5,
        },
      ],
    });

    const output = formatActiveOkrsPrompt([active], {
      now: "2026-12-04",
      ownerName: "  Alex  ",
      locale: "en-US",
    });

    expect(output).toContain("# Active OKRs");
    expect(output).toContain("- Date: 2026-12-04");
    expect(output).toContain("- Owner: Alex");
    expect(output).toContain("- Active objectives: 1");
    expect(output).toContain("## 1. Ship mobile experience");
    expect(output).toContain("- ID: `obj-1`");
    expect(output).toContain("2026 Q4 (2026-10-01 – 2026-12-31) · 27 days left");
    expect(output).toContain("- Progress: 60%");
    expect(output).toContain("- Note: Focus on core daily flows first.");
    expect(output).toContain(
      "1. Core screens ready [ID: `kr-1`] — 7 / 10 (Start: 0, Weight: 5, Progress: 70%)",
    );
    expect(output).toContain("- Measurement: Verified at 375px");
    expect(output).toContain(
      "2. Lighthouse score [ID: `kr-2`] — 80 / 90 (Start: 70, Weight: 5, Progress: 50%)",
    );
    expect(output).toContain("Please review these active OKRs and suggest improvements:");
    expect(output).toContain("```json");
    expect(output).toContain('"operations"');
    expect(output).toContain('"action": "create"');
    expect(output).toContain('"action": "update"');
    expect(output).toContain('"action": "delete"');
  });

  test("supports custom labels and omits optional lines when blank", () => {
    const active = makeObjective({
      title: "Goal",
      period: "custom",
      startDate: "2026-12-01",
      endDate: "2026-12-10",
      note: "   ",
    });

    const output = formatActiveOkrsPrompt([active], {
      now: "2026-12-04",
      labels: { heading: "目前進行中的 OKR", owner: "擁有者" },
    });

    expect(output).toContain("# 目前進行中的 OKR");
    expect(output).not.toContain("擁有者:");
    expect(output).not.toContain("- Note:");
    expect(output).not.toContain("- Key results:");
  });
});
