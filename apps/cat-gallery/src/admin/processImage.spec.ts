import { describe, expect, it } from "vitest";
import { parseExifDateTime, planVariants } from "./processImage";

describe("planVariants", () => {
  it("clamps every variant to the source width without enlargement", () => {
    expect(planVariants(500)).toEqual([
      { name: "thumb", width: 640, quality: 75, targetWidth: 500 },
      { name: "wall", width: 1280, quality: 82, targetWidth: 500 },
    ]);
    expect(planVariants(1000).map((v) => [v.name, v.targetWidth])).toEqual([
      ["thumb", 640],
      ["wall", 1000],
    ]);
  });

  it("skips the full variant at or below 1280px, like the bulk script", () => {
    expect(planVariants(1280).map((v) => v.name)).toEqual(["thumb", "wall"]);
    expect(planVariants(1281).map((v) => [v.name, v.targetWidth])).toEqual([
      ["thumb", 640],
      ["wall", 1280],
      ["full", 1281],
    ]);
  });

  it("caps at the 640/1280/2400 ladder for large sources", () => {
    expect(planVariants(6000).map((v) => v.targetWidth)).toEqual([640, 1280, 2400]);
  });

  it("returns nothing for unusable widths", () => {
    expect(planVariants(0)).toEqual([]);
    expect(planVariants(-5)).toEqual([]);
    expect(planVariants(Number.NaN)).toEqual([]);
  });
});

describe("parseExifDateTime", () => {
  it("converts EXIF format to ISO-like local time", () => {
    expect(parseExifDateTime("2026:01:02 03:04:05")).toBe("2026-01-02T03:04:05");
  });

  it("rejects anything else", () => {
    expect(parseExifDateTime("2026-01-02")).toBeNull();
    expect(parseExifDateTime(undefined)).toBeNull();
    expect(parseExifDateTime(42)).toBeNull();
  });
});
