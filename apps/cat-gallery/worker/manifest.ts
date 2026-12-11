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
