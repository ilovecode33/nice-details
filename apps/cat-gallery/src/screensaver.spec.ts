import { describe, expect, it } from "vitest";
import { photoIdSetKey, wallStripMatchesImages } from "./screensaver";

const img = (id: string) => ({ id });

describe("wallStripMatchesImages", () => {
  it("matches when the strip's distinct ids equal the gallery's, ignoring wrap repeats and order", () => {
    const strip = { photos: [img("b"), img("a"), img("b"), img("a")] };
    expect(wallStripMatchesImages(strip, [img("a"), img("b")])).toBe(true);
  });

  it("does not match after the gallery grew (strip saved with fewer photos)", () => {
    const strip = { photos: [img("only")] };
    const gallery = [img("only"), img("new-1"), img("new-2")];
    expect(wallStripMatchesImages(strip, gallery)).toBe(false);
  });

  it("does not match after a photo was purged from the gallery", () => {
    const strip = { photos: [img("a"), img("gone"), img("a")] };
    expect(wallStripMatchesImages(strip, [img("a")])).toBe(false);
  });

  it("keeps the last good strip while the current list is empty (loading/failed)", () => {
    expect(wallStripMatchesImages({ photos: [img("a")] }, [])).toBe(true);
  });

  it("never matches without a strip", () => {
    expect(wallStripMatchesImages(null, [img("a")])).toBe(false);
    expect(wallStripMatchesImages(null, [])).toBe(false);
  });
});

describe("photoIdSetKey", () => {
  it("deduplicates and sorts ids", () => {
    expect(photoIdSetKey([img("b"), img("a"), img("b")])).toBe("a\nb");
    expect(photoIdSetKey([])).toBe("");
  });
});
