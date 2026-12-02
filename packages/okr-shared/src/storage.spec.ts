import { afterEach, describe, expect, test, vi } from "vitest";
import { createSampleState } from "./sample";
import { loadState, saveState } from "./storage";
import { STORAGE_KEY } from "./types";
import type { OKRState, StoredOKRState } from "./types";

function memoryStorage(entries: Record<string, string> = {}): Storage {
  const store = new Map(Object.entries(entries));
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loadState", () => {
  test("returns sample data when no storage is available", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(loadState()).toEqual(createSampleState());
  });

  test("returns sample data when the key is missing", () => {
    expect(loadState(memoryStorage())).toEqual(createSampleState());
  });

  test("loads and normalizes a stored document", () => {
    const stored: StoredOKRState = {
      version: 2,
      objectives: [
        {
          id: "legacy",
          title: "Legacy",
          note: "",
          period: "2026 Q4",
          keyResults: [],
          createdAt: "2026-10-02T00:00:00.000Z",
          updatedAt: "2026-10-02T00:00:00.000Z",
        },
      ],
    };
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify(stored) });

    const loaded = loadState(storage);
    expect(loaded.objectives[0]?.startDate).toBe("2026-10-01");
    expect(loaded.objectives[0]?.endDate).toBe("2026-12-31");
    expect(loaded.objectives[0]?.period).toBe("2026 Q4");
  });

  test("falls back to sample data for malformed, invalid, or newer documents", () => {
    const sample = createSampleState();
    expect(loadState(memoryStorage({ [STORAGE_KEY]: "not json" }))).toEqual(sample);
    expect(loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 2 }) }))).toEqual(
      sample,
    );
    expect(
      loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 3, objectives: [] }) })),
    ).toEqual(sample);
  });

  test("falls back to sample data when reading throws", () => {
    const storage = memoryStorage();
    vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(loadState(storage)).toEqual(createSampleState());
  });

  test("uses the ambient localStorage when no argument is given", () => {
    const stored: OKRState = createSampleState();
    vi.stubGlobal("localStorage", memoryStorage({ [STORAGE_KEY]: JSON.stringify(stored) }));
    expect(loadState()).toEqual(stored);
  });
});

describe("saveState", () => {
  test("writes the document under the storage key and overwrites it", () => {
    const storage = memoryStorage();
    const first = createSampleState();
    const second: OKRState = { version: 2, objectives: [] };

    saveState(first, storage);
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? "null")).toEqual(first);
    saveState(second, storage);
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? "null")).toEqual(second);
    expect(storage.length).toBe(1);
  });

  test("uses the ambient localStorage when no argument is given", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    saveState(createSampleState());
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  test("silently ignores unavailable or failing storage", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => saveState(createSampleState())).not.toThrow();

    const storage = memoryStorage();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(() => saveState(createSampleState(), storage)).not.toThrow();
  });

  test("round-trips a state through the legacy adapter", () => {
    const storage = memoryStorage();
    const state = createSampleState();
    saveState(state, storage);
    expect(loadState(storage)).toEqual(state);
  });
});
