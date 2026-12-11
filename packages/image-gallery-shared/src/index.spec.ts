import { describe, expect, it } from "vitest";
import { DEFAULT_WALL_PARAMS, protobufFileName, protobufPackage } from "./index";

describe("image-gallery-shared", () => {
  it("pins the proto identity both sides generate from", () => {
    expect(protobufPackage).toBe("gallery");
    expect(protobufFileName).toBe("gallery.proto");
  });

  it("re-exports the wall defaults from photo-wall", () => {
    expect(DEFAULT_WALL_PARAMS.count).toBeGreaterThan(0);
    expect(DEFAULT_WALL_PARAMS.marginMin).toBeLessThan(DEFAULT_WALL_PARAMS.marginMax);
  });
});
