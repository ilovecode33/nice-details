import { describe, expect, it } from "vitest";
import { buildManifest } from "./manifest";
import type { PhotoEntry } from "./types";

function photo(partial: Partial<PhotoEntry>): PhotoEntry {
  return {
    id: "aaaaaaaaaaaaaaa1",
    sourceHash: "a".repeat(64),
    title: "cat",
    description: "",
    tags: [],
    takenAt: null,
    width: 100,
    height: 100,
    variants: {},
    ...partial,
  };
}

describe("buildManifest", () => {
  it("sorts by takenAt (nulls first) then id, and normalizes baseUrl", () => {
    const manifest = buildManifest(
      [
        photo({ id: "b", takenAt: "2026-01-02T00:00:00" }),
        photo({ id: "a", takenAt: "2026-01-01T00:00:00" }),
        photo({ id: "c", takenAt: null }),
      ],
      { title: "桂圓", subtitle: "", speed: 2 },
      "https://example.com/",
    );
    expect(manifest.version).toBe(2);
    expect(manifest.speed).toBe(2);
    expect(manifest.baseUrl).toBe("https://example.com");
    expect((manifest.images as PhotoEntry[]).map((p) => p.id)).toEqual(["c", "a", "b"]);
  });
});
