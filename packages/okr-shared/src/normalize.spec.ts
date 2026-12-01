import { afterEach, describe, expect, jest, test } from "bun:test";
import { normalizeObjective, normalizeState } from "./normalize";
import { todayIso } from "./period";
import { createSampleState } from "./sample";
import type { StoredObjective, StoredOKRState } from "./types";

afterEach(() => {
  jest.useRealTimers();
});

function legacy(overrides: Partial<StoredObjective> = {}): StoredObjective {
  return {
    id: "legacy",
    title: "Legacy",
    note: "",
    period: "2026 Q4",
    keyResults: [],
    createdAt: "2026-10-02T00:00:00.000Z",
    updatedAt: "2026-10-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("normalizeState", () => {
  test("keeps an optional key-result description", () => {
    const state: StoredOKRState = {
      ...createSampleState(),
      objectives: [
        legacy({
          keyResults: [
            {
              id: "kr-1",
              title: "Books",
              description: "Finished, not started.",
              start: 0,
              target: 12,
              current: 6,
              weight: 5,
            },
          ],
        }),
      ],
    };

    const normalized = normalizeState(state);
    expect(normalized.objectives[0]?.keyResults[0]?.description).toBe("Finished, not started.");
  });

  test("keeps valid deletion tombstones", () => {
    const state: StoredOKRState = {
      ...createSampleState(),
      deleted: {
        objectives: { gone: "2026-11-01T00:00:00.000Z" },
        keyResults: { "kept/kr": "2026-11-02T00:00:00.000Z" },
      },
    };

    const normalized = normalizeState(state);
    expect(normalized.deleted).toEqual({
      objectives: { gone: "2026-11-01T00:00:00.000Z" },
      keyResults: { "kept/kr": "2026-11-02T00:00:00.000Z" },
    });
    expect(normalized.objectives).toHaveLength(3);
  });

  test("trims a shared profile and keeps a cleared name", () => {
    const named = normalizeState({
      ...createSampleState(),
      profile: { name: "  Ada  ", updatedAt: "2026-11-28T00:00:00.000Z" },
    });
    expect(named.profile).toEqual({
      name: "Ada",
      updatedAt: "2026-11-28T00:00:00.000Z",
    });

    const cleared = normalizeState({
      ...createSampleState(),
      profile: { name: "   ", updatedAt: "2026-11-28T00:00:00.000Z" },
    });
    expect(cleared.profile).toEqual({
      name: "",
      updatedAt: "2026-11-28T00:00:00.000Z",
    });
  });

  test("drops a profile that is not a name and timestamp", () => {
    const state = {
      ...createSampleState(),
      profile: { name: 1 },
    } as unknown as StoredOKRState;

    expect(normalizeState(state).profile).toBeUndefined();
  });

  test("drops malformed tombstones instead of failing the load", () => {
    const state = {
      ...createSampleState(),
      deleted: { objectives: { gone: 42 }, keyResults: "nope" },
    } as unknown as StoredOKRState;

    expect(normalizeState(state).deleted).toBeUndefined();
  });

  test("keeps only one side of a partially valid tombstone map", () => {
    const objectives = normalizeState({
      ...createSampleState(),
      deleted: {
        objectives: { gone: "2026-11-01T00:00:00.000Z", bad: 7 },
        keyResults: "nope",
      },
    } as unknown as StoredOKRState);
    expect(objectives.deleted).toEqual({
      objectives: { gone: "2026-11-01T00:00:00.000Z" },
    });

    const keyResults = normalizeState({
      ...createSampleState(),
      deleted: { objectives: 3, keyResults: { "kept/kr": "2026-11-02" } },
    } as unknown as StoredOKRState);
    expect(keyResults.deleted).toEqual({
      keyResults: { "kept/kr": "2026-11-02" },
    });
  });
});

describe("normalizeObjective", () => {
  test("keeps explicit dates but recomputes the period label", () => {
    const normalized = normalizeObjective(
      legacy({ period: "Autumn", startDate: "2026-11-15", endDate: "2026-11-30" }),
    );
    expect(normalized).toMatchObject({
      startDate: "2026-11-15",
      endDate: "2026-11-30",
      period: "2026 Q4",
    });
  });

  test("derives the end date from an explicit start date", () => {
    expect(normalizeObjective(legacy({ startDate: "2026-11-15" }))).toMatchObject({
      startDate: "2026-11-15",
      endDate: "2027-01-15",
    });
  });

  test("ignores a quarter range that starts on another date", () => {
    expect(
      normalizeObjective(legacy({ period: "2026 Q4", startDate: "2026-11-15" })),
    ).toMatchObject({
      startDate: "2026-11-15",
      endDate: "2027-01-15",
    });
  });

  test("falls back to today when the creation date is unusable", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 10, 29, 12));
    const normalized = normalizeObjective(legacy({ period: "Autumn", createdAt: "bad" }));
    expect(normalized.startDate).toBe(todayIso());
    expect(normalized.endDate).toBe("2027-01-29");
  });
});
