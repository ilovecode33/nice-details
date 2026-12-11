import type { ProcessedImage, VariantName } from "./processImage";

/**
 * Admin API client for the Worker (`/api/admin/*`). The token comes from
 * the user at the gate and lives only in sessionStorage (this tab) — it
 * is never baked into the bundle and never sent anywhere but this origin.
 */

const TOKEN_KEY = "cat-gallery.adminToken";

export interface VariantMeta {
  key: string;
  hash: string;
  width: number;
  height: number;
  bytes: number;
}

/** One catalog entry, as returned by the Worker admin API. */
export interface AdminPhoto {
  id: string;
  sourceHash: string;
  title: string;
  description: string;
  tags: string[];
  takenAt: string | null;
  width: number;
  height: number;
  variants: Partial<Record<VariantName, VariantMeta>>;
}

export interface GallerySettings {
  title: string;
  subtitle: string;
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly hint?: string;
  constructor(message: string, status: number, hint?: string) {
    super(message);
    this.status = status;
    this.hint = hint;
  }
}

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string): void {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* private mode: the gate will simply ask again next visit */
  }
}

export function clearAdminToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

async function adminRequest<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...rest } = init;
  const headers = new Headers(rest.headers);
  const presented = token ?? getAdminToken();
  if (presented) headers.set("Authorization", `Bearer ${presented}`);
  let response: Response;
  try {
    response = await fetch(path, { ...rest, headers });
  } catch {
    throw new AdminApiError("network_error", 0);
  }
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const message =
      payload && typeof payload.error === "string" ? payload.error : `http_${response.status}`;
    const hint = payload && typeof payload.hint === "string" ? payload.hint : undefined;
    throw new AdminApiError(message, response.status, hint);
  }
  return payload as T;
}

/** Verify a token against GET /api/admin/me (503 = not configured, 401 = wrong). */
export async function verifyAdminToken(token: string): Promise<void> {
  await adminRequest("/api/admin/me", { token });
}

export async function listAdminPhotos(trashed: boolean): Promise<AdminPhoto[]> {
  const data = await adminRequest<{ photos: AdminPhoto[] }>(
    `/api/admin/photos${trashed ? "?trashed=1" : ""}`,
  );
  return data.photos;
}

/** Upload one processed image (variants + original + metadata) to the Worker. */
export async function createAdminPhoto(processed: ProcessedImage): Promise<AdminPhoto> {
  const form = new FormData();
  form.set("sourceHash", processed.sourceHash);
  form.set("title", processed.title);
  form.set("description", processed.description);
  form.set("tags", JSON.stringify(processed.tags));
  form.set("takenAt", processed.takenAt ?? "");
  form.set("width", String(processed.width));
  form.set("height", String(processed.height));
  for (const variant of processed.variants) {
    form.set(`variant_${variant.name}`, variant.blob, `${variant.name}.webp`);
  }
  form.set("original", processed.original, processed.original.name);
  const data = await adminRequest<{ photo: AdminPhoto }>("/api/admin/photos", {
    method: "POST",
    body: form,
  });
  return data.photo;
}

export async function patchAdminPhoto(
  id: string,
  patch: { title?: string; description?: string; tags?: string[] },
): Promise<AdminPhoto> {
  const data = await adminRequest<{ photo: AdminPhoto }>(
    `/api/admin/photos/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(patch) },
  );
  return data.photo;
}

export async function trashAdminPhoto(id: string): Promise<void> {
  await adminRequest(`/api/admin/photos/${encodeURIComponent(id)}/trash`, { method: "POST" });
}

export async function restoreAdminPhoto(id: string): Promise<void> {
  await adminRequest(`/api/admin/photos/${encodeURIComponent(id)}/restore`, { method: "POST" });
}

export async function purgeAdminPhoto(id: string): Promise<void> {
  await adminRequest(`/api/admin/photos/${encodeURIComponent(id)}/purge`, { method: "POST" });
}

export async function getAdminSettings(): Promise<GallerySettings> {
  const data = await adminRequest<{ settings: GallerySettings }>("/api/admin/settings");
  return data.settings;
}

export async function updateAdminSettings(settings: GallerySettings): Promise<GallerySettings> {
  const data = await adminRequest<{ settings: GallerySettings }>("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
  return data.settings;
}
