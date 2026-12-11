import type { GalleryConfig, GalleryImage } from "@ilovecode33/image-gallery-shared";

/**
 * Static-gallery mode: the whole gallery is one JSON manifest (produced by
 * scripts/upload-to-r2.mjs and served from object storage) instead of the
 * Rust API. Enabled when VITE_GALLERY_MANIFEST_URL points at the manifest;
 * unset means the classic API-backed mode.
 *
 * Identity is two-level content addressing: `sourceHash` is the full
 * SHA-256 of the original photo (lineage/dedupe, same definition as the
 * Rust backend), and each variant carries the SHA-256 of its encoded bytes
 * (`hash`), which the object key is derived from. The manifest stores keys
 * plus `baseUrl` separately so the images domain can move without
 * rewriting every URL.
 */

export interface ManifestVariant {
  /** Object key inside the bucket (not a URL). */
  key: string;
  /** Full SHA-256 of the encoded variant bytes. */
  hash: string;
  width: number;
  height: number;
  bytes: number;
}

export interface ManifestImage {
  /** Short prefix of sourceHash, used as the gallery entry id. */
  id: string;
  /** Full SHA-256 (64 hex chars) of the original file bytes. */
  sourceHash: string;
  title: string;
  description: string;
  tags: string[];
  /** ISO timestamp from EXIF capture time (pre-strip), or null when unknown. */
  takenAt: string | null;
  width: number;
  height: number;
  variants: {
    /** ~640px WebP for grids. */
    thumb: ManifestVariant;
    /** ~1280px WebP for the display wall (GalleryImage.src). */
    wall: ManifestVariant;
    /** ~2400px WebP, present only when the original is larger. */
    full?: ManifestVariant;
  };
}

export interface GalleryManifest {
  version: number;
  title: string;
  subtitle: string;
  generatedAt: string;
  /** Public base URL of the image bucket; variant keys resolve against it. */
  baseUrl: string;
  images: ManifestImage[];
}

const manifestUrl = import.meta.env.VITE_GALLERY_MANIFEST_URL as string | undefined;

export function isStaticManifestMode(): boolean {
  return Boolean(manifestUrl);
}

const READ_ONLY_MESSAGE =
  "This gallery is read-only (static manifest mode); upload via scripts/upload-to-r2.mjs.";

export function assertWritable(): void {
  if (isStaticManifestMode()) throw new Error(READ_ONLY_MESSAGE);
}

let manifestCache: Promise<GalleryManifest> | null = null;

export function loadManifest(): Promise<GalleryManifest> {
  if (!manifestUrl) return Promise.reject(new Error("VITE_GALLERY_MANIFEST_URL is not set."));
  manifestCache ??= fetch(manifestUrl).then(async (response) => {
    if (!response.ok) throw new Error(`Manifest request failed with status ${response.status}.`);
    return (await response.json()) as GalleryManifest;
  });
  return manifestCache;
}

/** Resolve a variant to a URL; tolerates legacy absolute URLs as keys. */
export function variantUrl(baseUrl: string, variant: ManifestVariant): string {
  if (variant.key.startsWith("http")) return variant.key;
  return `${baseUrl.replace(/\/$/, "")}/${variant.key}`;
}

export function manifestToGalleryImage(image: ManifestImage, baseUrl: string): GalleryImage {
  return {
    id: image.id,
    src: variantUrl(baseUrl, image.variants.wall),
    thumbSrc: variantUrl(baseUrl, image.variants.thumb),
    title: image.title,
    description: image.description,
    tags: image.tags,
    createdAt: image.takenAt ?? "",
    width: image.width,
    height: image.height,
    sourceHash: image.sourceHash,
  };
}

export async function fetchManifestConfig(): Promise<GalleryConfig> {
  const manifest = await loadManifest();
  return {
    title: manifest.title,
    subtitle: manifest.subtitle,
    images: manifest.images.map((image) => manifestToGalleryImage(image, manifest.baseUrl)),
  };
}

/** Random batch each call, mirroring the API playlist semantics. */
export async function fetchManifestPlaylist(count: number): Promise<GalleryImage[]> {
  const manifest = await loadManifest();
  const images = [...manifest.images];
  for (let i = images.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [images[i], images[j]] = [images[j]!, images[i]!];
  }
  return images.slice(0, count).map((image) => manifestToGalleryImage(image, manifest.baseUrl));
}
