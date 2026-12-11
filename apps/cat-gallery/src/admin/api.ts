import type { ProcessedImage, VariantName } from "./processImage";

/**
 * Admin API client for the Worker (`/api/admin/*`).
 *
 * Browser authentication is session-cookie based: sign-in happens either
 * by exchanging the recovery/script ADMIN_TOKEN once at
 * `POST /api/admin/session` (the Worker sets an HttpOnly cookie), or via
 * the auth-gatekeeper portal passkey flow (portal → one-time code →
 * `/auth/callback`). The raw token is never kept in browser storage;
 * scripts keep using Bearer tokens directly.
 */

const LEGACY_TOKEN_KEY = "cat-gallery.adminToken";

/**
 * Portal base URL for THIS deployment. Per-environment pairing, never a
 * source constant: the build-time `VITE_AUTH_PORTAL_URL` (injected by the
 * deploy workflow for the environment being built) wins; otherwise, on a
 * workers.dev hostname, derive the sibling gatekeeper worker
 * (`cat-gallery.<sub>.workers.dev` → `auth-gatekeeper.<sub>.workers.dev`).
 * Unset/other hosts → undefined (token fallback UI, no portal button).
 */
export function derivePortalUrlFromHostname(hostname: string): string | undefined {
  const labels = hostname.split(".");
  if (labels.length < 3 || labels.at(-2) !== "workers" || labels.at(-1) !== "dev") {
    return undefined;
  }
  // Production (`cat-gallery`) and preview (`cat-gallery-preview`) alike.
  const workerIndex = labels.findIndex(
    (label) => label === "cat-gallery" || label.startsWith("cat-gallery-"),
  );
  if (workerIndex === -1) return undefined;
  labels[workerIndex] = labels[workerIndex].replace("cat-gallery", "auth-gatekeeper");
  return `https://${labels.join(".")}`;
}

export const AUTH_PORTAL_URL: string | undefined =
  (import.meta.env.VITE_AUTH_PORTAL_URL as string | undefined) ??
  (typeof window !== "undefined"
    ? derivePortalUrlFromHostname(window.location.hostname)
    : undefined);

export function portalLoginUrl(returnTo = "/admin"): string {
  const base = (AUTH_PORTAL_URL ?? "").replace(/\/$/, "");
  return `${base}/login?app=cat-gallery&return_to=${encodeURIComponent(returnTo)}`;
}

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

/**
 * One-time migration: tokens stored by the previous sessionStorage flow.
 * `getStoredLegacyToken` reads them so AdminPage can exchange once for a
 * cookie and then clear the stored value.
 */
export function getStoredLegacyToken(): string | null {
  try {
    return sessionStorage.getItem(LEGACY_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearStoredLegacyToken(): void {
  try {
    sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, credentials: "same-origin" });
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

/** Probe the current session cookie (200 ok / 401 none / 503 not configured). */
export async function checkAdminSession(): Promise<void> {
  await adminRequest("/api/admin/me");
}

/** Exchange the recovery/script token for an HttpOnly session cookie. */
export async function loginWithToken(token: string): Promise<void> {
  await adminRequest("/api/admin/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token }),
  });
}

/** Revoke the current session cookie server-side. */
export async function logoutAdmin(): Promise<void> {
  await adminRequest("/api/admin/session", { method: "DELETE" });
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
