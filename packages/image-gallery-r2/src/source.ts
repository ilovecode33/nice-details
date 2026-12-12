import {
  manifestToGalleryImage,
  parseManifest,
  type GalleryConfig,
  type GalleryImage,
  type GalleryManifest,
} from "./manifest";

/**
 * Read-side strategy for a gallery's data source. An app picks one
 * implementation (the Rust API client, or the R2 manifest source below)
 * and routes `fetchConfig` / `fetchPlaylist` through it; `readOnly` tells
 * the UI that mutations have no backend to talk to.
 */
export interface GallerySource {
  readonly readOnly: boolean;
  /**
   * Load the gallery config. The manifest is fetched once and cached;
   * pass `{ forceRefresh: true }` to revalidate against the origin
   * (conditional requests make an unchanged manifest a cheap 304).
   */
  fetchConfig(options?: { forceRefresh?: boolean }): Promise<GalleryConfig>;
  fetchPlaylist(count: number, options?: { forceRefresh?: boolean }): Promise<GalleryImage[]>;
}

/**
 * Static-manifest source backed by object storage (Cloudflare R2): the
 * whole gallery is one JSON manifest, fetched once and cached. Image
 * variants load straight from the bucket's public domain. There is no
 * realtime channel and no write path — publishing means re-running the
 * upload tooling.
 */
export function createR2ManifestSource(
  manifestUrl: string,
  fetchImpl: typeof fetch = fetch,
): GallerySource {
  let manifestCache: Promise<{ manifest: GalleryManifest; degraded?: boolean }> | null = null;

  function loadManifest(
    forceRefresh = false,
  ): Promise<{ manifest: GalleryManifest; degraded?: boolean }> {
    if (forceRefresh) manifestCache = null;
    manifestCache ??= fetchImpl(manifestUrl).then(async (response) => {
      if (!response.ok) throw new Error(`Manifest request failed with status ${response.status}.`);
      const parsed = parseManifest(await response.json());
      if (parsed.status === "invalid") {
        throw new Error(`Invalid gallery manifest: ${parsed.reason}.`);
      }
      return { manifest: parsed.manifest, degraded: parsed.degraded };
    });
    return manifestCache;
  }

  return {
    readOnly: true,

    async fetchConfig(options?: { forceRefresh?: boolean }): Promise<GalleryConfig> {
      const { manifest, degraded } = await loadManifest(options?.forceRefresh ?? false);
      return {
        title: manifest.title,
        subtitle: manifest.subtitle,
        images: manifest.images.map((image) => manifestToGalleryImage(image, manifest.baseUrl)),
        speed: manifest.speed,
        degraded,
      };
    },

    /** Random batch each call, mirroring the API playlist semantics. */
    async fetchPlaylist(
      count: number,
      options?: { forceRefresh?: boolean },
    ): Promise<GalleryImage[]> {
      const { manifest } = await loadManifest(options?.forceRefresh ?? false);
      const images = [...manifest.images];
      for (let i = images.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [images[i], images[j]] = [images[j]!, images[i]!];
      }
      return images.slice(0, count).map((image) => manifestToGalleryImage(image, manifest.baseUrl));
    },
  };
}
