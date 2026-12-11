import { describe, expect, it } from "vitest";
import { hashString, seededShuffle, stableOrder } from "./shuffle";

describe("hashString", () => {
  it("is stable for the same input", () => {
    expect(hashString("guiyuan")).toBe(hashString("guiyuan"));
    expect(hashString("guiyuan")).not.toBe(hashString("longan"));
  });
});

describe("seededShuffle", () => {
  it("is deterministic for a seed and keeps every item", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const first = seededShuffle(items, 42);
    expect(seededShuffle(items, 42)).toEqual(first);
    expect([...first].sort((a, b) => a - b)).toEqual(items);
    expect(first).not.toEqual(items);
  });
});

describe("stableOrder", () => {
  it("keeps relative order of untouched items when one is added", () => {
    const base = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
    const before = stableOrder(base, 7).map((i) => i.id);
    const after = stableOrder([...base, { id: "e" }], 7)
      .map((i) => i.id)
      .filter((id) => id !== "e");
    expect(after).toEqual(before);
  });
});
