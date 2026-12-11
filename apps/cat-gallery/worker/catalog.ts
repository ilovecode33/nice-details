import type { Env, PhotoEntry, PhotoRow } from "./types";
import type { GallerySettings } from "./manifest";

function parseJson<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export function rowToPhoto(row: PhotoRow): PhotoEntry {
  return {
    id: row.id,
    sourceHash: row.source_hash,
    title: row.title,
    description: row.description,
    tags: parseJson(row.tags, []),
    takenAt: row.taken_at,
    width: row.width,
    height: row.height,
    variants: parseJson(row.variants, {}),
  };
}

const COLUMNS =
  "id, source_hash, title, description, tags, taken_at, width, height, variants, original_key, created_at, deleted_at";

export async function listPhotos(env: Env, trashed: boolean): Promise<PhotoEntry[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${COLUMNS} FROM photos WHERE deleted_at IS ${trashed ? "NOT NULL" : "NULL"}
     ORDER BY COALESCE(taken_at, ''), id`,
  ).all<PhotoRow>();
  return results.map(rowToPhoto);
}

export async function getPhotoById(env: Env, id: string): Promise<PhotoRow | null> {
  return env.DB.prepare(`SELECT ${COLUMNS} FROM photos WHERE id = ?`).bind(id).first<PhotoRow>();
}

export async function getPhotoBySourceHash(env: Env, sourceHash: string): Promise<PhotoRow | null> {
  return env.DB.prepare(`SELECT ${COLUMNS} FROM photos WHERE source_hash = ?`)
    .bind(sourceHash)
    .first<PhotoRow>();
}

export interface NewPhoto {
  entry: PhotoEntry;
  originalKey: string | null;
}

export async function insertPhoto(env: Env, photo: NewPhoto): Promise<void> {
  const { entry } = photo;
  await env.DB.prepare(
    `INSERT INTO photos
       (id, source_hash, title, description, tags, taken_at, width, height, variants, original_key, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      entry.id,
      entry.sourceHash,
      entry.title,
      entry.description,
      JSON.stringify(entry.tags),
      entry.takenAt,
      entry.width,
      entry.height,
      JSON.stringify(entry.variants),
      photo.originalKey,
      new Date().toISOString(),
    )
    .run();
}

export interface PhotoPatch {
  title?: string;
  description?: string;
  tags?: string[];
}

export async function updatePhoto(env: Env, id: string, patch: PhotoPatch): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];
  if (patch.title !== undefined) {
    sets.push("title = ?");
    values.push(patch.title);
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    values.push(patch.description);
  }
  if (patch.tags !== undefined) {
    sets.push("tags = ?");
    values.push(JSON.stringify(patch.tags));
  }
  if (sets.length === 0) return;
  values.push(id);
  await env.DB.prepare(`UPDATE photos SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...values)
    .run();
}

/** Point `original_key` at the archived original (attached after create). */
export async function setOriginalKey(env: Env, id: string, originalKey: string): Promise<void> {
  await env.DB.prepare("UPDATE photos SET original_key = ? WHERE id = ?")
    .bind(originalKey, id)
    .run();
}

export async function setTrashed(env: Env, id: string, trashed: boolean): Promise<void> {
  await env.DB.prepare("UPDATE photos SET deleted_at = ? WHERE id = ?")
    .bind(trashed ? new Date().toISOString() : null, id)
    .run();
}

export async function deletePhotoRow(env: Env, id: string): Promise<void> {
  await env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(id).run();
}

/** Clamp a playback speed to the UI slider's range/step; unusable → 1. */
export function clampGallerySpeed(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 1;
  const stepped = Math.round(parsed / 0.25) * 0.25;
  return Math.min(3, Math.max(0.25, stepped));
}

export async function getSettings(env: Env): Promise<GallerySettings> {
  const { results } = await env.DB.prepare("SELECT k, v FROM settings").all<{
    k: string;
    v: string;
  }>();
  const map = new Map(results.map((r) => [r.k, r.v]));
  return {
    title: map.get("title") ?? env.GALLERY_TITLE ?? "",
    subtitle: map.get("subtitle") ?? "",
    speed: clampGallerySpeed(map.get("speed") ?? 1),
  };
}

export async function setSettings(env: Env, settings: GallerySettings): Promise<void> {
  const stmt = env.DB.prepare(
    "INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v",
  );
  await env.DB.batch([
    stmt.bind("title", settings.title),
    stmt.bind("subtitle", settings.subtitle),
    stmt.bind("speed", String(clampGallerySpeed(settings.speed))),
  ]);
}
