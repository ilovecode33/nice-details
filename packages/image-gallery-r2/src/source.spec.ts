import { describe, expect, it, vi } from "vitest";
import type { GalleryManifest } from "./manifest";
import { createR2ManifestSource } from "./source";

const manifest: GalleryManifest = {
  version: 2,
  title: "Guiyuan",
  subtitle: "",
  speed: 2,
  generatedAt: "2026-12-11T00:00:00.000Z",
  baseUrl: "https://img.example.com",
  images: ["a", "b", "c"].map((letter) => ({
    id: letter.repeat(16),
    sourceHash: letter.repeat(64),
    title: `Photo ${letter}`,
    description: "",
    tags: [],
    takenAt: null,
    width: 100,
    height: 80,
    variants: {
      thumb: {
        key: `${letter}/thumb.webp`,
        hash: letter.repeat(64),
        width: 640,
        height: 480,
        bytes: 1,
      },
      wall: {
        key: `${letter}/wall.webp`,
        hash: letter.repeat(64),
        width: 1280,
        height: 960,
        bytes: 2,
      },
    },
  })),
};

function fakeFetch() {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => manifest,
  })) as unknown as typeof fetch;
}

describe("createR2ManifestSource", () => {
  it("rejects a manifest without an images array", async () => {
    const badFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ version: 2 }),
    })) as unknown as typeof fetch;
    const source = createR2ManifestSource("https://cdn.example.com/manifest.json", badFetch);
    await expect(source.fetchConfig()).rejects.toThrow(/Invalid gallery manifest/);
  });

  it("is read-only and maps the manifest to a gallery config", async () => {
    const source = createR2ManifestSource("https://cdn.example.com/manifest.json", fakeFetch());
    expect(source.readOnly).toBe(true);

    const config = await source.fetchConfig();
    expect(config.title).toBe("Guiyuan");
    expect(config.speed).toBe(2);
    expect(config.images).toHaveLength(3);
    expect(config.images[0]?.src).toBe("https://img.example.com/a/wall.webp");
    expect(config.images[0]?.sourceHash).toHaveLength(64);
  });

  it("forceRefresh refetches instead of serving the cached manifest", async () => {
    const fetchImpl = fakeFetch();
    const source = createR2ManifestSource("https://cdn.example.com/manifest.json", fetchImpl);

    await source.fetchConfig();
    await source.fetchConfig();
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    await source.fetchConfig({ forceRefresh: true });
    expect(fetchImpl).toHaveBeenCalledTimes(2);

    await source.fetchPlaylist(1, { forceRefresh: true });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("fetches the manifest once across config and playlist calls", async () => {
    const fetchImpl = fakeFetch();
    const source = createR2ManifestSource("https://cdn.example.com/manifest.json", fetchImpl);

    await source.fetchConfig();
    await source.fetchPlaylist(2);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("playlist respects count and returns distinct images", async () => {
    const source = createR2ManifestSource("https://cdn.example.com/manifest.json", fakeFetch());

    const batch = await source.fetchPlaylist(2);
    expect(batch).toHaveLength(2);
    expect(new Set(batch.map((image) => image.id)).size).toBe(2);

    expect(await source.fetchPlaylist(99)).toHaveLength(3);
  });

  it("surfaces HTTP failures", async () => {
    const failing = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({}),
    })) as unknown as typeof fetch;
    const source = createR2ManifestSource("https://cdn.example.com/manifest.json", failing);
    await expect(source.fetchConfig()).rejects.toThrow("status 500");
  });
});
