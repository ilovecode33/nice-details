import { describe, expect, test } from "vitest";
import { createSampleState } from "../sample";
import { HISTORY_VERSION, MAX_LOCAL_HISTORY, parseHistory, pushHistorySnapshot } from "./index";

describe("local version history", () => {
  test("pushes snapshots newest-first, deduplicates latest, and caps at 20", () => {
    const base = createSampleState();
    let seq = 0;
    let entries = pushHistorySnapshot([], {
      state: base,
      reason: "edit",
      now: "2026-12-01T00:00:00.000Z",
      createId: () => `h-${++seq}`,
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.objectiveCount).toBe(base.objectives.length);

    // Identical state does not create a duplicate snapshot
    entries = pushHistorySnapshot(entries, {
      state: base,
      reason: "manual",
      now: "2026-12-01T01:00:00.000Z",
      createId: () => `h-${++seq}`,
    });
    expect(entries).toHaveLength(1);

    for (let i = 1; i <= 25; i += 1) {
      entries = pushHistorySnapshot(entries, {
        state: {
          ...base,
          profile: {
            name: `User ${i}`,
            updatedAt: `2026-12-01T00:${String(i).padStart(2, "0")}:00.000Z`,
          },
        },
        reason: "edit",
        now: `2026-12-01T00:${String(i).padStart(2, "0")}:00.000Z`,
        createId: () => `h-${++seq}`,
      });
    }
    expect(entries).toHaveLength(MAX_LOCAL_HISTORY);
    expect(entries[0]?.state.profile?.name).toBe("User 25");
  });

  test("parses valid, empty, corrupt, and newer-version history records safely", () => {
    expect(parseHistory(undefined)).toEqual({ status: "ok", entries: [] });
    expect(parseHistory("bad").status).toBe("invalid");
    expect(parseHistory({ version: 0 }).status).toBe("invalid");
    expect(parseHistory({ version: HISTORY_VERSION + 1, entries: [] })).toEqual({
      status: "newer",
      version: HISTORY_VERSION + 1,
    });
    expect(parseHistory({ version: HISTORY_VERSION, entries: "bad" }).status).toBe("invalid");
    expect(parseHistory({ version: HISTORY_VERSION, entries: [{}] }).status).toBe("invalid");

    const sample = createSampleState();
    expect(
      parseHistory({
        version: HISTORY_VERSION,
        entries: [
          {
            id: "1",
            createdAt: "2026-12-01T00:00:00.000Z",
            reason: "edit",
            state: { version: 99 },
          },
        ],
      }),
    ).toEqual({ status: "newer", version: 99 });

    expect(
      parseHistory({
        version: HISTORY_VERSION,
        entries: [
          { id: "1", createdAt: "2026-12-01T00:00:00.000Z", reason: "edit", state: { version: 2 } },
        ],
      }).status,
    ).toBe("invalid");

    const ok = parseHistory({
      version: HISTORY_VERSION,
      entries: [
        {
          id: "h-1",
          createdAt: "2026-12-01T00:00:00.000Z",
          reason: "smart_import",
          state: sample,
        },
      ],
    });
    expect(ok.status).toBe("ok");
    if (ok.status !== "ok") throw new Error("expected ok");
    expect(ok.entries[0]?.objectiveCount).toBe(sample.objectives.length);
    expect(ok.entries[0]?.journalCount).toBe(0);
  });
});
