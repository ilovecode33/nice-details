import { describe, expect, it } from "vitest";
import { buildManifest, etagMatches, manifestETag } from "./manifest";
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

describe("manifestETag / etagMatches", () => {
  const make = (speed = 1) =>
    buildManifest([photo({})], { title: "t", subtitle: "", speed }, "https://example.com");

  it("is a quoted sha256 prefix and stable across generatedAt changes", async () => {
    const manifest = make();
    const etag = await manifestETag(manifest);
    expect(etag).toMatch(/^"[0-9a-f]{32}"$/);
    const regenerated = { ...manifest, generatedAt: new Date(Date.now() + 60_000).toISOString() };
    expect(await manifestETag(regenerated)).toBe(etag);
  });

  it("changes when gallery content changes", async () => {
    expect(await manifestETag(make(2))).not.toBe(await manifestETag(make(1)));
  });

  it("matches exact, weak, list, and star If-None-Match values", () => {
    const tag = '"abc123"';
    expect(etagMatches(tag, tag)).toBe(true);
    expect(etagMatches(`W/${tag}`, tag)).toBe(true);
    expect(etagMatches(`"other", ${tag}`, tag)).toBe(true);
    expect(etagMatches("*", tag)).toBe(true);
    expect(etagMatches(null, tag)).toBe(false);
    expect(etagMatches('"different"', tag)).toBe(false);
  });
});
