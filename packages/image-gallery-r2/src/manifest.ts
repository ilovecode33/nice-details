/**
 * Static-manifest wire format produced by the upload tooling (see
 * apps/image-gallery/scripts/upload-to-r2.mjs) and served from object
 * storage. Identity is two-level content addressing: `sourceHash` is the
 * full SHA-256 of the original photo (lineage/dedupe, same definition as
 * the Rust backend), and each variant carries the SHA-256 of its encoded
 * bytes (`hash`), which the object key is derived from. The manifest
 * stores keys plus `baseUrl` separately so the images domain can move
 * without rewriting every URL.
 */

/** Display-ready image in the shape gallery UIs consume (owned by this
 * package since the static-manifest strategy no longer needs the realtime
 * protobuf types from image-gallery-shared). */
export interface GalleryImage {
  id: string;
  /** Full-quality WebP for the display wall. */
  src: string;
  title: string;
  description: string;
  tags: string[];
  createdAt: string;
  width: number;
  height: number;
  /** Small WebP for grids. Empty when the manifest has no thumb variant. */
  thumbSrc: string;
  /** Full SHA-256 of the original uploaded file bytes (dedupe identity). */
  sourceHash: string;
}

export interface GalleryConfig {
  title: string;
  subtitle: string;
  images: GalleryImage[];
  /** Display-wall playback speed multiplier; absent in older manifests. */
  speed?: number;
}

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
  /** Display-wall playback speed multiplier; absent in older manifests. */
  speed?: number;
  generatedAt: string;
  /** Public base URL of the image bucket; variant keys resolve against it. */
  baseUrl: string;
  images: ManifestImage[];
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
