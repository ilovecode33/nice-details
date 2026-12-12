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
  /**
   * Responsive `srcset` candidates (`<url> <width>w`, ascending) across the
   * thumb/wall/full variants present. Lets display surfaces offer the
   * browser right-sized images instead of always downloading the wall
   * variant. Absent when the manifest carries no variants.
   */
  srcSet?: string;
  /** Full SHA-256 of the original uploaded file bytes (dedupe identity). */
  sourceHash: string;
}

export interface GalleryConfig {
  title: string;
  subtitle: string;
  images: GalleryImage[];
  /** Display-wall playback speed multiplier; absent in older manifests. */
  speed?: number;
  /**
   * True when the manifest declared a version this reader does not fully
   * understand (or none): rendering proceeds best-effort from the known
   * core shape instead of refusing the whole gallery.
   */
  degraded?: boolean;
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

/**
 * Highest manifest version this reader fully understands. Keep in sync with
 * the `version` literal emitted by the cat-gallery Worker's `buildManifest`.
 *
 * Compatibility contract (additive-only evolution): writers may add fields
 * or variants in newer versions; readers ignore unknown fields, fall back
 * between variants when one is absent, and render a degraded best-effort
 * gallery for newer versions instead of refusing it outright. A breaking
 * shape change ships as a new version with a migration step in
 * {@link parseManifest} plus a writer that keeps emitting the previous
 * version during transition — never by editing v1/v2 shapes in place.
 */
export const CURRENT_MANIFEST_VERSION = 2;

export type ManifestParseResult =
  | { status: "ok"; manifest: GalleryManifest; degraded?: boolean }
  | { status: "invalid"; reason: string };

/**
 * Gate a fetched manifest before mapping. Only a missing core shape (no
 * `images` array) is invalid; an unknown/missing/newer version still
 * renders via per-image fallbacks and is reported as `degraded`.
 */
export function parseManifest(input: unknown): ManifestParseResult {
  if (!input || typeof input !== "object") {
    return { status: "invalid", reason: "manifest is not an object" };
  }
  const record = input as { version?: unknown; images?: unknown };
  if (!Array.isArray(record.images)) {
    return { status: "invalid", reason: "manifest has no images array" };
  }
  const version = record.version;
  const understood =
    typeof version === "number" &&
    Number.isInteger(version) &&
    version >= 1 &&
    version <= CURRENT_MANIFEST_VERSION;
  // Drop entries that are not objects at all; per-field gaps inside real
  // entries are handled by manifestToGalleryImage fallbacks below.
  const images = (record.images as unknown[]).filter(
    (entry): entry is ManifestImage => entry !== null && typeof entry === "object",
  );
  const manifest = { ...(input as GalleryManifest), images };
  return understood ? { status: "ok", manifest } : { status: "ok", manifest, degraded: true };
}

/** Resolve a variant to a URL; tolerates legacy absolute URLs as keys. */
export function variantUrl(baseUrl: string, variant: ManifestVariant): string {
  if (variant.key.startsWith("http")) return variant.key;
  return `${baseUrl.replace(/\/$/, "")}/${variant.key}`;
}

export function manifestToGalleryImage(image: ManifestImage, baseUrl: string): GalleryImage {
  // Tolerant mapping for degraded/newer manifests: variants are optional at
  // runtime even though the current writer always emits thumb+wall, so each
  // surface falls back to whichever variant exists.
  const variants = image.variants ?? ({} as ManifestImage["variants"]);
  const present = [variants.thumb, variants.wall, variants.full].filter(
    (variant): variant is ManifestVariant => Boolean(variant),
  );
  const srcSet = present
    .sort((a, b) => a.width - b.width)
    .map((variant) => `${variantUrl(baseUrl, variant)} ${variant.width}w`)
    .join(", ");
  const fallback = variants.wall ?? variants.thumb ?? present[0];
  const largest = present[present.length - 1];
  return {
    id: image.id,
    src: fallback ? variantUrl(baseUrl, fallback) : "",
    thumbSrc: variants.thumb
      ? variantUrl(baseUrl, variants.thumb)
      : fallback
        ? variantUrl(baseUrl, fallback)
        : "",
    srcSet: srcSet || undefined,
    title: image.title ?? "",
    description: image.description ?? "",
    tags: Array.isArray(image.tags) ? image.tags : [],
    createdAt: image.takenAt ?? "",
    width: image.width || largest?.width || 0,
    height: image.height || largest?.height || 0,
    sourceHash: image.sourceHash ?? "",
  };
}
