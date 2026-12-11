import { createR2ManifestSource, type GallerySource } from "@ilovecode33/image-gallery-r2";

/**
 * Data-source selection for this app. When VITE_GALLERY_MANIFEST_URL is set
 * the gallery is served by the R2 static-manifest strategy (read-only, no
 * realtime); otherwise the classic Rust API client in api.ts is used. The
 * strategy itself lives in @ilovecode33/image-gallery-r2 — this module is
 * only the app's wiring point.
 */

const manifestUrl = import.meta.env.VITE_GALLERY_MANIFEST_URL as string | undefined;

export const r2Source: GallerySource | null = manifestUrl
  ? createR2ManifestSource(manifestUrl)
  : null;

export function isStaticManifestMode(): boolean {
  return r2Source !== null;
}

const READ_ONLY_MESSAGE =
  "This gallery is managed from the admin page at /admin (or scripts/upload-to-r2.mjs --api).";

export function assertWritable(): void {
  if (r2Source) throw new Error(READ_ONLY_MESSAGE);
}
