import type { PhotoEntry } from "./types";

export interface GallerySettings {
  title: string;
  subtitle: string;
  /** Display-wall playback speed multiplier (0.25–3, step 0.25). */
  speed: number;
}

/**
 * Build manifest v2 (the shape @ilovecode33/image-gallery-r2 consumes)
 * from catalog rows. Object keys and the public base URL stay separate so
 * moving to a custom images domain never requires rewriting entries.
 * Wire evolution is additive-only: readers tolerate newer versions
 * best-effort (see parseManifest in @ilovecode33/image-gallery-r2); never
 * edit the v1/v2 shapes in place.
 */
export function buildManifest(
  photos: PhotoEntry[],
  settings: GallerySettings,
  baseUrl: string,
): Record<string, unknown> {
  const images = [...photos].sort(
    (a, b) => (a.takenAt ?? "").localeCompare(b.takenAt ?? "") || a.id.localeCompare(b.id),
  );
  return {
    version: 2,
    title: settings.title,
    subtitle: settings.subtitle,
    speed: settings.speed,
    generatedAt: new Date().toISOString(),
    baseUrl: baseUrl.replace(/\/$/, ""),
    images,
  };
}

/**
 * Strong ETag for a manifest: a content hash over everything except
 * `generatedAt` (which changes per request and must not bust caches).
 * Identical gallery/settings content always yields the same tag, so
 * conditional requests (`If-None-Match`) answer 304 until an upload,
 * purge, or settings change actually alters the manifest.
 */
export async function manifestETag(manifest: Record<string, unknown>): Promise<string> {
  const { generatedAt: _generatedAt, ...stable } = manifest;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(stable)),
  );
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `"${hex.slice(0, 32)}"`;
}

/** Whether an `If-None-Match` header value matches `etag` (weak/list/`*` aware). */
export function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  return ifNoneMatch
    .split(",")
    .map((tag) => tag.trim().replace(/^W\//, ""))
    .some((tag) => tag === "*" || tag === etag);
}
