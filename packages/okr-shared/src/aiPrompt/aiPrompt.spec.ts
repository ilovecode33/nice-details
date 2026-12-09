import { describe, expect, test } from "vitest";
import type { JournalEntry } from "../journal";
import type { Objective } from "../types";
import { collectObjectiveBacklinks, formatActiveOkrsPrompt, selectActiveObjectives } from "./index";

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
      "2. Lighthouse score [ID: `kr-2`] — 80 / 90 (Start: 70, Weight: 5, Progress: 50%, Pace: behind)",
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

  test("includes linked journal context within window, supports modes, and collects backlinks", () => {
    const active = makeObjective({ id: "obj-1", title: "Ship mobile experience" });
    const journals: JournalEntry[] = [
      {
        schemaVersion: 1,
        id: "j-recent",
        date: "2026-12-02",
        title: "Mobile polish",
        body: "Finished touch sheet gesture and verified 375px.",
        links: [{ type: "objective", objectiveId: "obj-1" }],
        createdAt: "2026-12-02T10:00:00.000Z",
        updatedAt: "2026-12-02T10:00:00.000Z",
      },
      {
        schemaVersion: 1,
        id: "j-old",
        date: "2026-10-05",
        title: "Early kickoff",
        body: "Initial scoping.",
        links: [{ type: "keyResult", objectiveId: "obj-1", keyResultId: "kr-1" }],
        createdAt: "2026-10-05T10:00:00.000Z",
        updatedAt: "2026-10-05T10:00:00.000Z",
      },
      {
        schemaVersion: 1,
        id: "j-other",
        date: "2026-12-03",
        title: "Unrelated",
        body: "Different goal.",
        links: [{ type: "objective", objectiveId: "obj-2" }],
        createdAt: "2026-12-03T10:00:00.000Z",
        updatedAt: "2026-12-03T10:00:00.000Z",
      },
    ];

    expect(collectObjectiveBacklinks(active, undefined)).toEqual([]);
    expect(collectObjectiveBacklinks(active, journals).map((j) => j.id)).toEqual([
      "j-recent",
      "j-old",
    ]);

    const recentOnly = formatActiveOkrsPrompt([active], {
      now: "2026-12-04",
      mode: "risk_focus",
      journals,
      journalDays: 14,
    });
    expect(recentOnly).toContain("Audit these active OKRs for delivery risk and focus:");
    expect(recentOnly).toContain("Recent linked journal notes:");
    expect(recentOnly).toContain("Mobile polish");
    expect(recentOnly).not.toContain("Early kickoff");
    expect(recentOnly).not.toContain("Unrelated");

    const allLinked = formatActiveOkrsPrompt([active], {
      now: "2026-12-04",
      journals,
      journalDays: "all",
    });
    expect(allLinked).toContain("Early kickoff");

    const planningEmpty = formatActiveOkrsPrompt([], {
      now: "2026-12-04",
      mode: "quarter_planning",
    });
    expect(planningEmpty).toContain("Help me plan and refine OKRs for this period:");
    expect(planningEmpty).toContain("```json");
  });
});
