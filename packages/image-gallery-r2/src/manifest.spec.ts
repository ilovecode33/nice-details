import { describe, expect, it } from "vitest";
import {
  manifestToGalleryImage,
  variantUrl,
  type ManifestImage,
  type ManifestVariant,
} from "./manifest";

const wall: ManifestVariant = {
  key: "cat/0123456789abcdef/aaaaaaaaaaaaaaaa.webp",
  hash: "a".repeat(64),
  width: 1280,
  height: 960,
  bytes: 123456,
};

const image: ManifestImage = {
  id: "0123456789abcdef",
  sourceHash: "0123456789abcdef".repeat(4),
  title: "Guiyuan sleeping",
  description: "On the sofa",
  tags: ["cat"],
  takenAt: "2026-01-02T15:04:05",
  width: 4032,
  height: 3024,
  variants: {
    thumb: { ...wall, key: "cat/0123456789abcdef/bbbbbbbbbbbbbbbb.webp", width: 640, height: 480 },
    wall,
  },
};

describe("manifestToGalleryImage", () => {
  it("resolves variant keys against baseUrl and keeps the full sourceHash", () => {
    const galleryImage = manifestToGalleryImage(image, "https://img.example.com/");
    expect(galleryImage.id).toBe(image.id);
    expect(galleryImage.src).toBe(`https://img.example.com/${wall.key}`);
    expect(galleryImage.thumbSrc).toBe(
      `https://img.example.com/cat/0123456789abcdef/bbbbbbbbbbbbbbbb.webp`,
    );
    expect(galleryImage.createdAt).toBe(image.takenAt);
    expect(galleryImage.sourceHash).toBe("0123456789abcdef".repeat(4));
    expect(galleryImage.sourceHash).toHaveLength(64);
    expect(galleryImage.width).toBe(4032);
  });

  it("falls back to an empty createdAt when takenAt is null", () => {
    expect(manifestToGalleryImage({ ...image, takenAt: null }, "").createdAt).toBe("");
  });
});

describe("variantUrl", () => {
  it("passes absolute URLs through unchanged (legacy manifests)", () => {
    const legacy = { ...wall, key: "https://cdn.example.com/x.webp" };
    expect(variantUrl("https://img.example.com", legacy)).toBe("https://cdn.example.com/x.webp");
  });

  it("joins baseUrl and key with exactly one slash", () => {
    expect(variantUrl("https://img.example.com", wall)).toBe(`https://img.example.com/${wall.key}`);
    expect(variantUrl("https://img.example.com/", wall)).toBe(
      `https://img.example.com/${wall.key}`,
    );
  });
});
