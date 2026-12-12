import { apiKeySatisfies, type ApiKeyScope } from "./apiKeys";
import type { Authorization } from "./auth";
import {
  clampGallerySpeed,
  getPhotoById,
  getSettings,
  listPhotos,
  rowToPhoto,
  setSettings,
  setTrashed,
  updatePhoto,
  type PhotoPatch,
} from "./catalog";
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_WIDTH,
  MAX_UPLOAD_PIXELS,
  payloadAdmissionError,
  uploadDimensionError,
  uploadVariantName,
} from "./mcpAdmission";
import { createPhoto } from "./photos";
import type { Env } from "./types";
import { isWebP, webpDimensions } from "./webp";

/**
 * MCP tool surface over the admin catalog (see `mcp.ts` for the protocol
 * layer and `mcpAdmission.ts` for the upload admission rules).
 *
 * The MCP endpoint is a thin API + auth layer: it performs no image
 * processing. `upload_photo` receives ONE client-compressed WebP
 * artifact (base64) and feeds it through the exact same validation,
 * dedupe, content-addressed storage, and D1 catalog write as the
 * multipart `POST /api/admin/photos` upload (`createPhoto`), storing it
 * as thumb/wall/full by width — the manifest reader falls back to
 * whichever single variant exists. There is no archived-original part
 * on this path (originals remain with the bulk script / web admin).
 * Scope rules mirror the REST router: `upload` scope may only upload;
 * `manage` adds list/patch/trash/restore/settings. There is deliberately
 * no purge tool — permanent deletion stays in the `/admin` UI
 * (two-step confirm) for full-strength credentials only.
 */

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpToolResult {
  text: string;
  isError?: boolean;
  /** Machine-readable payload, surfaced as MCP structuredContent. */
  data?: unknown;
}

const SOURCE_HASH_PATTERN = /^[a-f0-9]{64}$/i;

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "upload_photo",
    description:
      `Add one photo to the gallery from a SINGLE client-compressed WebP artifact (base64). ` +
      `Compression happens locally on the client (see scripts/compress-upload.mjs; any compressor works if the artifact passes admission): ` +
      `decoded size ≤ 2 MiB, width ≤ ${MAX_UPLOAD_WIDTH}px, ≤ ${MAX_UPLOAD_PIXELS / 1_000_000} MP — no minimum size, small images upload exactly like large ones. ` +
      `The tool validates WebP + dimensions, dedupes by sourceHash (SHA-256 of the original file), stores the content-addressed artifact under the variant matching its width (thumb/wall/full), and catalogs the photo. Returns the created/deduped photo.`,
    inputSchema: {
      type: "object",
      properties: {
        sourceHash: {
          type: "string",
          description: "SHA-256 hex (64 chars) of the original file bytes — the dedupe identity.",
        },
        data: {
          type: "string",
          description:
            "The one compressed WebP image as base64 (data URI prefix allowed). Decoded ≤ 2 MiB, width ≤ 2400px, ≤ 8.64 MP.",
        },
        title: { type: "string", description: "Photo title (defaults to the file-derived id)." },
        description: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        takenAt: {
          type: "string",
          description:
            "ISO local datetime `YYYY-MM-DDTHH:MM:SS` from EXIF, or from the compressor.",
        },
        width: { type: "number", description: "Source width px (defaults to the artifact width)." },
        height: {
          type: "number",
          description: "Source height px (defaults to the artifact height).",
        },
      },
      required: ["sourceHash", "data"],
      additionalProperties: false,
    },
  },
  {
    name: "list_photos",
    description:
      "List gallery photos (or the trash with trashed=true) with titles, tags, and variant metadata.",
    inputSchema: {
      type: "object",
      properties: {
        trashed: { type: "boolean", description: "List trashed photos instead (default false)." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "update_photo",
    description: "Update a photo's title, description, and/or tags by id (from list_photos).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "trash_photo",
    description:
      "Move a photo to trash (recoverable via restore_photo). Does not delete any bytes.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "restore_photo",
    description: "Restore a trashed photo back into the gallery.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "get_settings",
    description: "Read gallery settings (title, subtitle, playback speed).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "update_settings",
    description:
      "Update gallery title/subtitle/playback speed (speed 0.25–3, step 0.25). Omitted fields keep their current values.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        subtitle: { type: "string" },
        speed: { type: "number" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_auth_info",
    description:
      "Report how this request authenticated (bearer / session / api-key + scope). Never returns secret material.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function toolError(text: string): McpToolResult {
  return { text, isError: true };
}

function toolJson(data: unknown): McpToolResult {
  return { text: JSON.stringify(data), data };
}

function satisfies(authz: Authorization, required: ApiKeyScope): boolean {
  return (
    authz.via === "bearer" ||
    authz.via === "session" ||
    (authz.apiKeyScope !== null && apiKeySatisfies(authz.apiKeyScope, required))
  );
}

/** Decode base64 (optional data-URI prefix, whitespace tolerant). Throws on invalid input. */
export function decodeBase64(data: string): Uint8Array {
  const cleaned = data.replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function uploadPhoto(args: Record<string, unknown>, env: Env): Promise<McpToolResult> {
  const sourceHash = typeof args.sourceHash === "string" ? args.sourceHash.toLowerCase() : "";
  if (!SOURCE_HASH_PATTERN.test(sourceHash)) {
    return toolError("sourceHash must be a SHA-256 hex string (64 hex chars) of the original file");
  }
  if (typeof args.data !== "string" || !args.data) {
    return toolError("data is required: the single compressed WebP artifact as base64");
  }

  // Admission first: the base64-length check rejects oversized payloads
  // before any decode/allocation; dimension admission reads only the
  // WebP header, still before storage.
  const admission = payloadAdmissionError({
    name: "image",
    data: args.data,
    maxBytes: MAX_UPLOAD_BYTES,
  });
  if (admission) return toolError(admission);

  let bytes: Uint8Array;
  try {
    bytes = decodeBase64(args.data);
  } catch {
    return toolError("image is not valid base64");
  }
  if (!isWebP(bytes))
    return toolError("image is not a WebP artifact — compress locally to WebP first");
  const dims = webpDimensions(bytes);
  if (!dims) return toolError("image has unreadable WebP dimensions");
  const dimensionError = uploadDimensionError(dims);
  if (dimensionError) return toolError(dimensionError);

  const tags = Array.isArray(args.tags)
    ? args.tags.filter((t): t is string => typeof t === "string")
    : [];
  const variantName = uploadVariantName(dims.width);
  const form = new FormData();
  form.set("sourceHash", sourceHash);
  form.set("title", typeof args.title === "string" ? args.title : "");
  form.set("description", typeof args.description === "string" ? args.description : "");
  form.set("tags", JSON.stringify(tags));
  form.set("takenAt", typeof args.takenAt === "string" ? args.takenAt : "");
  form.set(
    "width",
    String(typeof args.width === "number" && Number.isFinite(args.width) ? args.width : dims.width),
  );
  form.set(
    "height",
    String(
      typeof args.height === "number" && Number.isFinite(args.height) ? args.height : dims.height,
    ),
  );
  form.set(
    `variant_${variantName}`,
    new Blob([bytes.buffer as ArrayBuffer], { type: "image/webp" }),
    `${variantName}.webp`,
  );

  // createPhoto only reads `request.formData()` — feed it the parts we
  // just validated so the MCP path and the REST multipart path share one
  // validation/storage/catalog implementation.
  const response = await createPhoto({ formData: async () => form } as unknown as Request, env);
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const message = body && typeof body.error === "string" ? body.error : `http_${response.status}`;
    return toolError(`upload_photo failed (${response.status}): ${message}`);
  }
  return toolJson(body ?? { ok: true });
}

function requirePhotoId(args: Record<string, unknown>): string | null {
  return typeof args.id === "string" && args.id ? args.id : null;
}

export async function callMcpTool(
  name: string,
  args: Record<string, unknown>,
  authz: Authorization,
  env: Env,
): Promise<McpToolResult> {
  // Scope gate mirrors the REST router (see index.ts).
  if (name === "upload_photo") {
    if (!satisfies(authz, "upload"))
      return toolError("forbidden_scope: this credential may not upload");
  } else if (name !== "get_auth_info") {
    if (!satisfies(authz, "manage")) {
      return toolError(
        "forbidden_scope: this credential is upload-only; list/patch/trash/settings need a manage-scoped key (mint one in /admin)",
      );
    }
  }

  switch (name) {
    case "get_auth_info":
      return toolJson({
        ok: true,
        via: authz.via,
        ...(authz.apiKeyScope ? { scope: authz.apiKeyScope } : {}),
      });
    case "upload_photo":
      return uploadPhoto(args, env);
    case "list_photos": {
      const photos = await listPhotos(env, args.trashed === true);
      return toolJson({ photos, count: photos.length });
    }
    case "update_photo": {
      const id = requirePhotoId(args);
      if (!id) return toolError("id is required");
      const patch: PhotoPatch = {};
      if (typeof args.title === "string") patch.title = args.title;
      if (typeof args.description === "string") patch.description = args.description;
      if (Array.isArray(args.tags)) {
        patch.tags = args.tags.filter((t): t is string => typeof t === "string");
      }
      if (Object.keys(patch).length === 0) {
        return toolError("nothing to update: pass title, description, and/or tags");
      }
      if (!(await getPhotoById(env, id))) return toolError(`photo not found: ${id}`);
      await updatePhoto(env, id, patch);
      const updated = await getPhotoById(env, id);
      return toolJson({ photo: updated ? rowToPhoto(updated) : null });
    }
    case "trash_photo":
    case "restore_photo": {
      const id = requirePhotoId(args);
      if (!id) return toolError("id is required");
      if (!(await getPhotoById(env, id))) return toolError(`photo not found: ${id}`);
      const trashed = name === "trash_photo";
      await setTrashed(env, id, trashed);
      return toolJson({ ok: true, id, trashed });
    }
    case "get_settings": {
      const settings = await getSettings(env);
      return toolJson({ settings });
    }
    case "update_settings": {
      const current = await getSettings(env);
      const settings = {
        title: typeof args.title === "string" ? args.title : current.title,
        subtitle: typeof args.subtitle === "string" ? args.subtitle : current.subtitle,
        speed: typeof args.speed === "number" ? clampGallerySpeed(args.speed) : current.speed,
      };
      await setSettings(env, settings);
      return toolJson({ settings });
    }
    default:
      return toolError(`unknown tool: ${name}`);
  }
}
