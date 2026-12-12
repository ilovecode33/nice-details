import { sha256Hex } from "@ilovecode33/auth-passkey";
import { createServerLogger } from "@ilovecode33/telemetry";

const workerLogger = (env: Env) =>
  createServerLogger({
    namespace: "cat-gallery-worker",
    apiKey: env.POSTHOG_KEY,
    host: env.POSTHOG_HOST,
    environment: env.APP_ENV,
  });
import {
  deletePhotoRow,
  getPhotoById,
  getPhotoBySourceHash,
  insertPhoto,
  rowToPhoto,
  setOriginalKey,
  setTrashed,
  updatePhoto,
  type PhotoPatch,
} from "./catalog";
import type { Env, PhotoEntry, VariantMeta, VariantName } from "./types";
import { isWebP, webpDimensions } from "./webp";

const VARIANT_NAMES: VariantName[] = ["thumb", "wall", "full"];
const SOURCE_HASH_PATTERN = /^[a-f0-9]{64}$/;

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }
}

/**
 * Create a catalog entry from a multipart upload. The client (browser /
 * local script) supplies the original file bytes hash plus pre-encoded
 * WebP variants — the Worker only validates, content-addresses, stores,
 * and catalogs. That keeps image processing off Cloudflare (no paid
 * Images transform needed) while the catalog stays the single truth.
 * The original bytes are optional here: the bulk script sends them in
 * the same request, the web admin attaches them afterwards (see
 * `attachOriginal`) so the photo goes live as soon as variants land.
 */
export async function createPhoto(request: Request, env: Env): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("expected multipart form data", 400);
  }

  const sourceHash = String(form.get("sourceHash") ?? "").toLowerCase();
  if (!SOURCE_HASH_PATTERN.test(sourceHash)) {
    return jsonError("sourceHash must be a SHA-256 hex string", 400);
  }
  const existing = await getPhotoBySourceHash(env, sourceHash);
  if (existing) {
    return Response.json({ photo: rowToPhoto(existing), deduped: true });
  }

  const width = Number(form.get("width") ?? 0);
  const height = Number(form.get("height") ?? 0);
  const takenAtRaw = String(form.get("takenAt") ?? "");
  const entry: PhotoEntry = {
    id: sourceHash.slice(0, 16),
    sourceHash,
    title: String(form.get("title") ?? ""),
    description: String(form.get("description") ?? ""),
    tags: parseTags(form.get("tags") as string | null),
    takenAt: takenAtRaw || null,
    width: Number.isFinite(width) ? width : 0,
    height: Number.isFinite(height) ? height : 0,
    variants: {},
  };

  const uploadedKeys: string[] = [];
  try {
    // Validate and hash every variant before storing anything, then put
    // them all in parallel — a bad variant can no longer leave orphaned
    // objects behind, and three sequential R2 round-trips become one.
    interface PreparedVariant {
      name: VariantName;
      key: string;
      meta: VariantMeta;
      bytes: Uint8Array;
    }
    const prepared: PreparedVariant[] = [];
    for (const name of VARIANT_NAMES) {
      const file = form.get(`variant_${name}`);
      if (!(file instanceof File)) continue;
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!isWebP(bytes)) return jsonError(`variant_${name} is not a WebP image`, 400);
      const dims = webpDimensions(bytes);
      if (!dims) return jsonError(`variant_${name} has unreadable dimensions`, 400);
      const hash = await sha256Hex(bytes);
      const key = `v1/${entry.id}/${hash.slice(0, 16)}.webp`;
      prepared.push({
        name,
        key,
        bytes,
        meta: { key, hash, width: dims.width, height: dims.height, bytes: bytes.byteLength },
      });
    }
    if (prepared.length === 0) {
      return jsonError("at least one variant_<name> WebP file is required", 400);
    }
    const puts = await Promise.allSettled(
      prepared.map((variant) =>
        env.GALLERY_BUCKET.put(variant.key, variant.bytes, {
          httpMetadata: {
            contentType: "image/webp",
            cacheControl: "public, max-age=31536000, immutable",
          },
        }),
      ),
    );
    prepared.forEach((variant, i) => {
      if (puts[i].status === "fulfilled") uploadedKeys.push(variant.key);
    });
    if (puts.some((result) => result.status === "rejected")) {
      const failed = puts.find((result) => result.status === "rejected");
      workerLogger(env).error(
        "createPhoto variant store failed",
        failed && failed.status === "rejected" ? failed.reason : undefined,
      );
      await Promise.allSettled(uploadedKeys.map((k) => env.GALLERY_BUCKET.delete(k)));
      return jsonError("failed to store photo", 500);
    }
    for (const variant of prepared) entry.variants[variant.name] = variant.meta;
    if (!entry.width || !entry.height) {
      const largest = entry.variants.full ?? entry.variants.wall ?? entry.variants.thumb;
      if (largest) {
        entry.width = largest.width;
        entry.height = largest.height;
      }
    }
    if (!entry.title) entry.title = entry.id;

    let originalKey: string | null = null;
    const original = form.get("original");
    if (original instanceof File && env.ORIGINALS_BUCKET) {
      originalKey = `blobs/${sourceHash}`;
      await env.ORIGINALS_BUCKET.put(originalKey, await original.arrayBuffer(), {
        httpMetadata: { contentType: original.type || "application/octet-stream" },
      });
    }

    await insertPhoto(env, { entry, originalKey });
  } catch (error) {
    await Promise.allSettled(uploadedKeys.map((k) => env.GALLERY_BUCKET.delete(k)));
    workerLogger(env).error("createPhoto failed", error);
    return jsonError("failed to store photo", 500);
  }

  return Response.json({ photo: entry }, { status: 201 });
}

/**
 * Attach the original file to a photo that was created from variants
 * alone (the web admin uploads variants first so the photo goes live
 * immediately, then sends the original in the background). Idempotent:
 * the key is content-addressed by source hash, so re-attaching simply
 * overwrites the same object. The create endpoint still accepts an
 * `original` part for the bulk script's single-request flow.
 */
export async function attachOriginal(request: Request, env: Env, id: string): Promise<Response> {
  const row = await getPhotoById(env, id);
  if (!row) return jsonError("photo not found", 404);
  if (!env.ORIGINALS_BUCKET) return jsonError("originals bucket not configured", 503);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("expected multipart form data", 400);
  }
  const original = form.get("original");
  if (!(original instanceof File)) return jsonError("original file is required", 400);

  const originalKey = `blobs/${row.source_hash}`;
  await env.ORIGINALS_BUCKET.put(originalKey, await original.arrayBuffer(), {
    httpMetadata: { contentType: original.type || "application/octet-stream" },
  });
  await setOriginalKey(env, id, originalKey);
  return Response.json({ ok: true });
}

export async function patchPhoto(request: Request, env: Env, id: string): Promise<Response> {
  const row = await getPhotoById(env, id);
  if (!row) return jsonError("photo not found", 404);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("expected JSON body", 400);
  }
  const patch: PhotoPatch = {};
  if (typeof body.title === "string") patch.title = body.title;
  if (typeof body.description === "string") patch.description = body.description;
  if (Array.isArray(body.tags)) {
    patch.tags = body.tags.filter((t): t is string => typeof t === "string");
  }
  await updatePhoto(env, id, patch);
  const updated = await getPhotoById(env, id);
  return Response.json({ photo: updated ? rowToPhoto(updated) : null });
}

export async function trashPhoto(env: Env, id: string, trashed: boolean): Promise<Response> {
  const row = await getPhotoById(env, id);
  if (!row) return jsonError("photo not found", 404);
  await setTrashed(env, id, trashed);
  return Response.json({ ok: true });
}

/** Permanent delete: only from trash. Removes catalog row and every stored object. */
export async function purgePhoto(env: Env, id: string): Promise<Response> {
  const row = await getPhotoById(env, id);
  if (!row) return jsonError("photo not found", 404);
  if (!row.deleted_at) return jsonError("move the photo to trash before purging", 409);
  const photo = rowToPhoto(row);
  const keys = Object.values(photo.variants)
    .map((v) => v?.key)
    .filter(Boolean) as string[];
  await Promise.allSettled(keys.map((k) => env.GALLERY_BUCKET.delete(k)));
  if (row.original_key && env.ORIGINALS_BUCKET) {
    await env.ORIGINALS_BUCKET.delete(row.original_key).catch(() => undefined);
  }
  await deletePhotoRow(env, id);
  return Response.json({ ok: true });
}
