import { describe, expect, test } from "vitest";
import { createAnonymousDistinctId, getOrCreateAnonymousDistinctId } from "./distinctId";

describe("anonymous distinct IDs", () => {
  test("generates unique anon-prefixed identifiers", () => {
    const a = createAnonymousDistinctId();
    const b = createAnonymousDistinctId();
    expect(a.startsWith("anon_")).toBe(true);
    expect(b.startsWith("anon_")).toBe(true);
    expect(a).not.toBe(b);
  });

  test("persists and reuses an anonymous UV identifier when storage is available", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    const first = getOrCreateAnonymousDistinctId("test.uv.id", storage);
    const second = getOrCreateAnonymousDistinctId("test.uv.id", storage);
    expect(first).toBe(second);
    expect(first.startsWith("anon_")).toBe(true);
  });

  test("falls back gracefully when storage throws or is unavailable", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const a = getOrCreateAnonymousDistinctId("test.uv.id", throwingStorage);
    const b = getOrCreateAnonymousDistinctId("test.uv.id", null);
    expect(a.startsWith("anon_")).toBe(true);
    expect(b.startsWith("anon_")).toBe(true);
  });
});
