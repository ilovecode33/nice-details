import type { GalleryConfig, GalleryImage } from "@ilovecode33/image-gallery-shared";
import { manifestToGalleryImage, type GalleryManifest } from "./manifest";

/**
 * Read-side strategy for a gallery's data source. An app picks one
 * implementation (the Rust API client, or the R2 manifest source below)
 * and routes `fetchConfig` / `fetchPlaylist` through it; `readOnly` tells
 * the UI that mutations have no backend to talk to.
 */
export interface GallerySource {
  readonly readOnly: boolean;
  fetchConfig(): Promise<GalleryConfig>;
  fetchPlaylist(count: number): Promise<GalleryImage[]>;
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
  let manifestCache: Promise<GalleryManifest> | null = null;

  function loadManifest(): Promise<GalleryManifest> {
    manifestCache ??= fetchImpl(manifestUrl).then(async (response) => {
      if (!response.ok) throw new Error(`Manifest request failed with status ${response.status}.`);
      return (await response.json()) as GalleryManifest;
    });
    return manifestCache;
  }

  return {
    readOnly: true,

    async fetchConfig(): Promise<GalleryConfig> {
      const manifest = await loadManifest();
      return {
        title: manifest.title,
        subtitle: manifest.subtitle,
        images: manifest.images.map((image) => manifestToGalleryImage(image, manifest.baseUrl)),
      };
    },

    /** Random batch each call, mirroring the API playlist semantics. */
    async fetchPlaylist(count: number): Promise<GalleryImage[]> {
      const manifest = await loadManifest();
      const images = [...manifest.images];
      for (let i = images.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [images[i], images[j]] = [images[j]!, images[i]!];
      }
      return images.slice(0, count).map((image) => manifestToGalleryImage(image, manifest.baseUrl));
    },
  };
}
