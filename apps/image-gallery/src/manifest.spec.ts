import { describe, expect, it } from "vitest";
import { isStaticManifestMode, manifestToGalleryImage, type ManifestImage } from "./manifest";

const image: ManifestImage = {
  id: "0123456789abcdef",
  title: "Guiyuan sleeping",
  description: "On the sofa",
  tags: ["cat"],
  takenAt: "2026-01-02T15:04:05",
  width: 4032,
  height: 3024,
  variants: {
    thumb: "https://img.example.com/cat/0123456789abcdef-640.webp",
    wall: "https://img.example.com/cat/0123456789abcdef-1280.webp",
    full: "https://img.example.com/cat/0123456789abcdef-2400.webp",
  },
};

describe("manifestToGalleryImage", () => {
  it("maps the wall variant to src and thumb to thumbSrc", () => {
    const galleryImage = manifestToGalleryImage(image);
    expect(galleryImage.id).toBe(image.id);
    expect(galleryImage.src).toBe(image.variants.wall);
    expect(galleryImage.thumbSrc).toBe(image.variants.thumb);
    expect(galleryImage.createdAt).toBe(image.takenAt);
    expect(galleryImage.sourceHash).toBe(image.id);
    expect(galleryImage.width).toBe(4032);
  });

  it("falls back to an empty createdAt when takenAt is null", () => {
    expect(manifestToGalleryImage({ ...image, takenAt: null }).createdAt).toBe("");
  });
});

describe("isStaticManifestMode", () => {
  it("is off when VITE_GALLERY_MANIFEST_URL is unset (test env)", () => {
    expect(isStaticManifestMode()).toBe(false);
  });
});
