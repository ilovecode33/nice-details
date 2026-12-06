import { describe, expect, test } from "vitest";
import { deleteJournalEntry, mergeStates } from "../merge";
import { parseState } from "../schema";
import { createInitialStoreSnapshot, reduceOkrStore } from "../storeMachine";
import type { OKRState } from "../types";
import {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  dedupeJournalLinks,
  isNewerJournalEntry,
  parseJournalEntry,
  sortJournalEntries,
  type JournalEntry,
} from "./index";

function makeEntry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
    id: "j-1",
    date: "2026-12-06",
    title: "Weekly reflection",
    body: "Shipped the first milestone.",
    content: "<p>Shipped the first milestone.</p>",
    links: [{ type: "objective", objectiveId: "obj-1" }],
    createdAt: "2026-12-06T09:00:00.000Z",
    updatedAt: "2026-12-06T09:00:00.000Z",
    ...overrides,
  };
}

function makeState(overrides: Partial<OKRState> = {}): OKRState {
  return {
    version: 2,
    objectives: [],
    ...overrides,
  };
}

describe("journal schema & helpers", () => {
  test("parses a valid v1 journal entry and deduplicates links", () => {
    const raw = makeEntry({
      links: [
        { type: "objective", objectiveId: "obj-1" },
        { type: "objective", objectiveId: "obj-1" },
        { type: "keyResult", objectiveId: "obj-1", keyResultId: "kr-2" },
      ],
    });
    const result = parseJournalEntry(raw);
    expect(result.status).toBe("ok");
    if (result.status !== "ok") throw new Error("Expected status ok");
    expect(result.migrated).toBe(false);
    expect(result.entry.links).toEqual([
      { type: "objective", objectiveId: "obj-1" },
      { type: "keyResult", objectiveId: "obj-1", keyResultId: "kr-2" },
    ]);
  });

  test("preserves newer schemaVersion entries untouched as status 'newer'", () => {
    const future = makeEntry({
      schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION + 1,
      futureBlock: { blocks: ["v2"] },
    } as Partial<JournalEntry>);
    const result = parseJournalEntry(future);
    expect(result.status).toBe("newer");
    if (result.status !== "newer") throw new Error("Expected status newer");
    expect(result.version).toBe(CURRENT_JOURNAL_SCHEMA_VERSION + 1);
    expect(isNewerJournalEntry(result.entry)).toBe(true);
    expect((result.entry as Record<string, unknown>).futureBlock).toEqual({ blocks: ["v2"] });
  });

  test("rejects malformed entries without schemaVersion", () => {
    expect(parseJournalEntry(null).status).toBe("invalid");
    expect(parseJournalEntry({ id: "j-1" }).status).toBe("invalid");
    expect(parseJournalEntry({ schemaVersion: 1, id: 123 }).status).toBe("invalid");
    expect(
      parseJournalEntry({ schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION + 1, id: 123 }).status,
    ).toBe("invalid");
  });

  test("falls back invalid entry date from createdAt during normalization", () => {
    const result = parseJournalEntry(makeEntry({ date: "invalid-date" }));
    expect(result.status).toBe("ok");
    if (result.status !== "ok") throw new Error("Expected ok");
    expect(result.entry.date).toBe("2026-12-06");
  });

  test("sorts newest calendar date first, then updatedAt desc, then id tie-breaker", () => {
    const older = makeEntry({
      id: "j-1",
      date: "2026-12-04",
      updatedAt: "2026-12-06T12:00:00.000Z",
    });
    const newerEarly = makeEntry({
      id: "j-2",
      date: "2026-12-06",
      updatedAt: "2026-12-06T08:00:00.000Z",
    });
    const newerLateB = makeEntry({
      id: "j-b",
      date: "2026-12-06",
      updatedAt: "2026-12-06T11:00:00.000Z",
    });
    const newerLateA = makeEntry({
      id: "j-a",
      date: "2026-12-06",
      updatedAt: "2026-12-06T11:00:00.000Z",
    });
    expect(
      sortJournalEntries([older, newerEarly, newerLateB, newerLateA]).map((e) => e.id),
    ).toEqual(["j-a", "j-b", "j-2", "j-1"]);
  });

  test("dedupeJournalLinks preserves first-seen order", () => {
    expect(
      dedupeJournalLinks([
        { type: "keyResult", objectiveId: "o1", keyResultId: "k1" },
        { type: "objective", objectiveId: "o1" },
        { type: "keyResult", objectiveId: "o1", keyResultId: "k1" },
      ]),
    ).toEqual([
      { type: "keyResult", objectiveId: "o1", keyResultId: "k1" },
      { type: "objective", objectiveId: "o1" },
    ]);
  });
});

describe("journal persistence, merge & storeMachine", () => {
  test("v2 OKRState loads with or without journals and preserves newer journal entries", () => {
    const withoutJournals = parseState(makeState());
    expect(withoutJournals.status).toBe("ok");
    if (withoutJournals.status !== "ok") throw new Error("Expected status ok");
    expect(withoutJournals.state.journals).toBeUndefined();

    const withJournals = parseState(
      makeState({
        journals: [
          makeEntry({ id: "j-1" }),
          makeEntry({ id: "j-future", schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION + 2 }),
        ],
      }),
    );
    expect(withJournals.status).toBe("ok");
    if (withJournals.status !== "ok") throw new Error("Expected status ok");
    expect(withJournals.state.journals?.map((e) => e.id)).toEqual(["j-1", "j-future"]);
    expect(withJournals.state.journals?.[1]?.schemaVersion).toBe(
      CURRENT_JOURNAL_SCHEMA_VERSION + 2,
    );
  });

  test("mergeStates resolves concurrent journal edits commutatively and respects tombstones", () => {
    const local = makeState({
      journals: [
        makeEntry({ id: "j-1", body: "Local edit", updatedAt: "2026-12-06T10:00:00.000Z" }),
        makeEntry({ id: "j-2", body: "Local only", updatedAt: "2026-12-06T09:00:00.000Z" }),
      ],
    });
    const remoteBase = makeState({
      journals: [
        makeEntry({ id: "j-1", body: "Remote newer", updatedAt: "2026-12-06T11:00:00.000Z" }),
        makeEntry({ id: "j-2", body: "Local only", updatedAt: "2026-12-06T09:00:00.000Z" }),
      ],
    });
    const remote = deleteJournalEntry(remoteBase, "j-2", "2026-12-06T12:00:00.000Z");

    const ab = mergeStates(local, remote);
    const ba = mergeStates(remote, local);

    expect(ab).toEqual(ba);
    expect(ab.journals).toHaveLength(1);
    expect(ab.journals?.[0]?.id).toBe("j-1");
    expect(ab.journals?.[0]?.body).toBe("Remote newer");
    expect(ab.deleted?.journals?.["j-2"]).toBe("2026-12-06T12:00:00.000Z");

    // Equal timestamps break ties deterministically via canonical comparison,
    // and multiple surviving entries sort deterministically by createdAt/id.
    const tieA = makeState({
      journals: [
        makeEntry({
          id: "j-tie-b",
          body: "Alpha",
          createdAt: "2026-12-06T10:00:00.000Z",
          updatedAt: "2026-12-06T10:00:00.000Z",
        }),
        makeEntry({
          id: "j-tie-a",
          body: "Early",
          createdAt: "2026-12-05T10:00:00.000Z",
          updatedAt: "2026-12-06T10:00:00.000Z",
        }),
      ],
    });
    const tieB = makeState({
      journals: [
        makeEntry({
          id: "j-tie-b",
          body: "Beta",
          createdAt: "2026-12-06T10:00:00.000Z",
          updatedAt: "2026-12-06T10:00:00.000Z",
        }),
      ],
    });
    expect(mergeStates(tieA, tieB)).toEqual(mergeStates(tieB, tieA));
  });

  test("storeMachine saves, removes, and refuses to overwrite newer-schema entries", () => {
    const initial = reduceOkrStore(createInitialStoreSnapshot(), {
      type: "loadSucceeded",
      state: makeState({
        journals: [
          makeEntry({ id: "j-future", schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION + 1 }),
        ],
      }),
      view: null,
      onboarding: { status: "none" },
    });

    const saved = reduceOkrStore(initial, {
      type: "saveJournalEntry",
      entry: makeEntry({ id: "j-new", body: "Fresh note" }),
      now: "2026-12-06T13:00:00.000Z",
    });
    expect(saved.context.stateRevision).toBe(1);
    expect(saved.context.state?.journals?.map((e) => e.id)).toEqual(["j-future", "j-new"]);

    // Updating an existing v1 entry replaces it in place.
    const updated = reduceOkrStore(saved, {
      type: "saveJournalEntry",
      entry: makeEntry({ id: "j-new", body: "Edited note" }),
      now: "2026-12-06T13:02:00.000Z",
    });
    expect(updated.context.state?.journals?.find((e) => e.id === "j-new")?.body).toBe(
      "Edited note",
    );

    // Attempting to overwrite the newer-schema entry is a no-op.
    const blocked = reduceOkrStore(updated, {
      type: "saveJournalEntry",
      entry: makeEntry({ id: "j-future", body: "Downgraded" }),
      now: "2026-12-06T13:05:00.000Z",
    });
    expect(blocked).toBe(updated);

    const removed = reduceOkrStore(updated, { type: "removeJournalEntry", id: "j-new" });
    expect(removed.context.state?.journals?.map((e) => e.id)).toEqual(["j-future"]);
    expect(removed.context.state?.deleted?.journals?.["j-new"]).toBeDefined();
  });
});
