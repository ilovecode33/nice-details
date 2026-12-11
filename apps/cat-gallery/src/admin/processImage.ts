import ExifReader from "exifreader";
import { encodeWebp } from "./webpEncoder";

const HEIC_NAME = /\.(heic|heif)$/i;
const HEIC_MIME = /^image\/hei[cf]$/i;

function isHeic(file: File): boolean {
  return HEIC_NAME.test(file.name) || HEIC_MIME.test(file.type);
}

/**
 * Browser-side image processing for the admin page. Mirrors the bulk
 * script (scripts/upload-to-r2.mjs): bake EXIF orientation, emit WebP
 * variants at 640/1280/2400 with no enlargement — re-encoding the
 * pixels strips EXIF/GPS by construction. Decoding stays native
 * (hardware-accelerated, and the only way Safari can decode HEIC);
 * resizing is a stepwise canvas downscale; WebP encoding uses the
 * shipped WASM libwebp codec in a worker (see webpEncoder.ts) so it
 * also works where the canvas has no WebP encoder (Safari). The
 * server Worker only validates, hashes, and catalogs.
 */

export type VariantName = "thumb" | "wall" | "full";

export interface VariantSpec {
  name: VariantName;
  width: number;
  quality: number;
}

export const VARIANT_SPECS: VariantSpec[] = [
  { name: "thumb", width: 640, quality: 75 },
  { name: "wall", width: 1280, quality: 82 },
  { name: "full", width: 2400, quality: 85 },
];

export interface PlannedVariant extends VariantSpec {
  /** Target width after clamping to the source (never enlarged). */
  targetWidth: number;
}

/**
 * Pure planning helper (unit-tested): which variants to encode for a
 * source of the given width. Same rules as the bulk script — the full
 * variant is skipped at or below 1280px, others clamp without
 * enlargement.
 */
export function planVariants(sourceWidth: number): PlannedVariant[] {
  if (!Number.isFinite(sourceWidth) || sourceWidth <= 0) return [];
  const width = Math.round(sourceWidth);
  return VARIANT_SPECS.filter((spec) => !(spec.name === "full" && width <= 1280)).map((spec) => ({
    ...spec,
    targetWidth: Math.min(spec.width, width),
  }));
}

/** "2026:01:02 03:04:05" (EXIF) → "2026-01-02T03:04:05", else null. */
export function parseExifDateTime(description: unknown): string | null {
  if (typeof description !== "string") return null;
  const match = description.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  return match ? `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}` : null;
}

export type AdminImageErrorCode = "heic-unsupported" | "decode-failed" | "webp-unsupported";

/** Processing failures the admin page maps to a localized, per-file message. */
export class AdminImageError extends Error {
  readonly code: AdminImageErrorCode;
  constructor(code: AdminImageErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface ProcessedImage {
  sourceHash: string;
  title: string;
  description: string;
  tags: string[];
  takenAt: string | null;
  width: number;
  height: number;
  variants: Array<{ name: VariantName; blob: Blob }>;
  original: File;
}

async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function exifTakenAt(file: File): Promise<string | null> {
  try {
    const tags = (await ExifReader.load(file)) as unknown as Record<
      string,
      { description?: unknown } | undefined
    >;
    return parseExifDateTime(tags.DateTimeOriginal?.description);
  } catch {
    return null;
  }
}

function defaultTitle(filename: string): string {
  const dot = filename.lastIndexOf(".");
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  return base.replace(/[_-]+/g, " ").trim();
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

async function decodeWithBitmap(file: File): Promise<DecodedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  return {
    source: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    close: () => bitmap.close(),
  };
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = url;
  });
}

async function decodeWithImg(file: File): Promise<DecodedImage> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(url);
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("empty image");
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

async function decodeImage(file: File): Promise<DecodedImage> {
  try {
    return await decodeWithBitmap(file);
  } catch {
    try {
      return await decodeWithImg(file);
    } catch {
      throw new AdminImageError(
        isHeic(file) ? "heic-unsupported" : "decode-failed",
        isHeic(file)
          ? "This browser cannot decode HEIC"
          : "This browser could not decode this image",
      );
    }
  }
}

/**
 * Render every planned variant by stepwise downscale: the largest
 * canvas draws from the decoded bitmap, each smaller one draws from
 * the previous canvas — one full-resolution sampling pass instead of
 * three, and better downscale quality than a single big shrink.
 */
function renderVariantCanvases(
  decoded: DecodedImage,
  plans: PlannedVariant[],
): Map<VariantName, HTMLCanvasElement> {
  const canvases = new Map<VariantName, HTMLCanvasElement>();
  let source: CanvasImageSource = decoded.source;
  const descending = [...plans].sort((a, b) => b.targetWidth - a.targetWidth);
  for (const plan of descending) {
    const height = Math.max(1, Math.round((decoded.height * plan.targetWidth) / decoded.width));
    const canvas = document.createElement("canvas");
    canvas.width = plan.targetWidth;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new AdminImageError("decode-failed", "Canvas is unavailable");
    ctx.drawImage(source, 0, 0, plan.targetWidth, height);
    canvases.set(plan.name, canvas);
    source = canvas;
  }
  return canvases;
}

async function encodeVariantCanvas(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new AdminImageError("decode-failed", "Canvas is unavailable");
  try {
    return await encodeWebp(() => ctx.getImageData(0, 0, canvas.width, canvas.height), quality);
  } catch {
    // WASM paths failed; last resort is the native canvas encoder.
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality / 100),
  );
  if (!blob) throw new AdminImageError("decode-failed", "WebP encoding failed");
  if (blob.type !== "image/webp") {
    // Safari has no canvas WebP encoder and silently falls back to PNG —
    // refuse it: the Worker only accepts WebP, and a clear error beats a
    // confusing 400. (The WASM paths above normally make this unreachable.)
    throw new AdminImageError("webp-unsupported", "This browser cannot encode WebP");
  }
  return blob;
}

/**
 * Convert one picked file into upload-ready parts: SHA-256 of the
 * original (its identity), EXIF capture time, and WebP variant blobs.
 * Throws AdminImageError with a stable code when the browser cannot
 * decode (notably HEIC outside Safari) or cannot encode WebP.
 */
export async function processImageFile(
  file: File,
  meta: { title?: string; description?: string; tags?: string[] } = {},
): Promise<ProcessedImage> {
  const decoded = await decodeImage(file);
  try {
    const plans = planVariants(decoded.width);
    const canvases = renderVariantCanvases(decoded, plans);
    // Encode every variant concurrently and hash/read EXIF from the
    // original file at the same time — none of them depend on each other.
    const [variants, sourceHash, takenAt] = await Promise.all([
      Promise.all(
        plans.map(async (plan) => ({
          name: plan.name,
          blob: await encodeVariantCanvas(
            canvases.get(plan.name) as HTMLCanvasElement,
            plan.quality,
          ),
        })),
      ),
      sha256Hex(file),
      exifTakenAt(file),
    ]);
    return {
      sourceHash,
      title: meta.title?.trim() || defaultTitle(file.name),
      description: meta.description ?? "",
      tags: meta.tags ?? [],
      takenAt,
      width: decoded.width,
      height: decoded.height,
      variants,
      original: file,
    };
  } finally {
    decoded.close();
  }
}
