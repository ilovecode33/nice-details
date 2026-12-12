import type { VariantName } from "./types";

/**
 * Admission rules for MCP photo uploads — the single source of truth
 * shared by the remote MCP endpoint (`/mcp`) and the standalone local
 * compression CLI (`scripts/compress-upload.mjs`).
 *
 * The MCP upload is ONE artifact: a single client-compressed WebP that
 * the manifest reader serves as src/thumb/srcSet via its
 * whichever-variant-exists fallback. There is no variant triple and no
 * archived original on this path (originals remain with the bulk script
 * and the web admin). Compression itself is deliberately NOT an MCP
 * concern: any local tool may produce the artifact (the shipped CLI is
 * just the reference compressor), as long as it passes admission:
 *
 *  Artifact (sent to `upload_photo` as base64):
 *   - decoded size ≤ MAX_UPLOAD_BYTES (2 MiB): a ≤2400px WebP photo at
 *     gallery quality is normally well under 1.3 MiB, so 2 MiB already
 *     carries generous headroom for detailed shots;
 *   - width ≤ MAX_UPLOAD_WIDTH (2400px, the gallery's full variant cap;
 *     anything wider only wastes bandwidth — the local compressor
 *     downscales). There is deliberately NO minimum width: small images
 *     upload through the MCP exactly like large ones, fully
 *     automatically, and are stored under the variant name matching
 *     their width (see `uploadVariantName`);
 *   - ≤ MAX_UPLOAD_PIXELS (8.64 MP = 2400×3600, a full-width 3:2
 *     portrait) so extreme aspect slices cannot smuggle huge bitmaps in.
 *  Base64 length is checked BEFORE decoding, so an oversized payload is
 *  rejected without allocating its decoded buffer; dimensions come from
 *  the WebP header, also before storage.
 *
 *  Source (local, before compression — CLI only):
 *   - file size ≤ MAX_SOURCE_BYTES (32 MiB): local decode/encode of a
 *     bigger file risks multi-GB intermediate bitmaps on the client;
 *   - ≤ MAX_SOURCE_PIXELS (64 MP): covers 48 MP phone stills while
 *     rejecting gigapixel panoramas/scans the gallery cannot use.
 */

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const MAX_UPLOAD_WIDTH = 2400;
/** Width ceilings for variant naming: ≤640 thumb, ≤1280 wall, else full. */
export const THUMB_MAX_WIDTH = 640;
export const WALL_MAX_WIDTH = 1280;
export const MAX_UPLOAD_PIXELS = 8_640_000;
export const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
export const MAX_SOURCE_PIXELS = 64_000_000;

/** Human-readable MiB rendering for error messages ("32 MiB"). */
export function formatMiB(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MiB`;
}

/**
 * Decoded byte count implied by a base64 string, without decoding:
 * every 4 chars encode 3 bytes, minus trailing `=` padding.
 */
export function estimatedBase64Bytes(data: string): number {
  const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((data.length * 3) / 4) - padding);
}

export interface SourceInfo {
  bytes: number;
  width: number;
  height: number;
}

/** Admission message when a local source file is too big, else null. */
export function sourceAdmissionError(info: SourceInfo): string | null {
  if (info.bytes > MAX_SOURCE_BYTES) {
    return (
      `source file is ${formatMiB(info.bytes)} — over the ${formatMiB(MAX_SOURCE_BYTES)} ` +
      `local compression limit; export a smaller copy (e.g. JPEG/HEIC instead of RAW) and retry`
    );
  }
  const pixels = info.width * info.height;
  if (pixels > MAX_SOURCE_PIXELS) {
    return (
      `source image is ${info.width}×${info.height} (${Math.round(pixels / 1_000_000)} MP) — ` +
      `over the ${MAX_SOURCE_PIXELS / 1_000_000} MP local compression limit; ` +
      `downscale it locally first (the gallery caps at 2400px wide)`
    );
  }
  return null;
}

export interface PayloadPart {
  /** Tool-field name for messages, e.g. `image`. */
  name: string;
  /** Base64 payload as sent by the client. */
  data: string;
  maxBytes: number;
}

/**
 * Admission for one base64 payload part: length-derived size first (no
 * decode). Returns an actionable message, or null when admitted.
 */
export function payloadAdmissionError(part: PayloadPart): string | null {
  const estimated = estimatedBase64Bytes(part.data);
  if (estimated > part.maxBytes) {
    return (
      `${part.name} is ~${formatMiB(estimated)} decoded — over the ` +
      `${formatMiB(part.maxBytes)} MCP admission limit; re-compress it smaller locally`
    );
  }
  return null;
}

/** Dimension admission for the single uploaded artifact, else null. */
export function uploadDimensionError(dims: { width: number; height: number }): string | null {
  if (dims.width < 1 || dims.height < 1) {
    return "image has unreadable dimensions";
  }
  if (dims.width > MAX_UPLOAD_WIDTH) {
    return (
      `image width ${dims.width}px exceeds the ${MAX_UPLOAD_WIDTH}px MCP maximum — ` +
      `downscale it locally to ${MAX_UPLOAD_WIDTH}px wide before uploading`
    );
  }
  const pixels = dims.width * dims.height;
  if (pixels > MAX_UPLOAD_PIXELS) {
    return (
      `image is ${dims.width}×${dims.height} (${(pixels / 1_000_000).toFixed(2)} MP) — ` +
      `over the ${MAX_UPLOAD_PIXELS / 1_000_000} MP MCP limit; downscale it locally first`
    );
  }
  return null;
}

/** Catalog variant name for a single-artifact upload of the given width. */
export function uploadVariantName(width: number): VariantName {
  if (width <= THUMB_MAX_WIDTH) return "thumb";
  if (width <= WALL_MAX_WIDTH) return "wall";
  return "full";
}
