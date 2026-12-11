import type {
  GalleryConfig,
  GalleryImage,
  ImageInput,
  UploadInput,
} from "@ilovecode33/image-gallery-shared";
import { logger } from "./utils/logger";
import {
  assertWritable,
  fetchManifestConfig,
  fetchManifestPlaylist,
  isStaticManifestMode,
} from "./manifest";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? "GET";
  const start = performance.now();
  try {
    const response = await fetch(path, init);
    const payload = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      const message =
        payload &&
        typeof payload === "object" &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : `Request failed with status ${response.status}.`;
      logger.warn(
        `HTTP ${method} ${path} -> ${response.status} in ${Math.round(performance.now() - start)}ms: ${message}`,
      );
      throw new Error(message);
    }

    logger.debug(
      `HTTP ${method} ${path} -> ${response.status} in ${Math.round(performance.now() - start)}ms`,
    );
    return payload as T;
  } catch (e) {
    // Avoid double-reporting HTTP errors we already logged above.
    if (!(e instanceof Error && e.message.startsWith("Request failed"))) {
      logger.error(`HTTP ${method} ${path} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    throw e;
  }
}

export function fetchConfig(): Promise<GalleryConfig> {
  if (isStaticManifestMode()) return fetchManifestConfig();
  return request<GalleryConfig>("/api/config");
}

/** Next random batch of photos for the screensaver wall. */
export function fetchPlaylist(count: number): Promise<GalleryImage[]> {
  if (isStaticManifestMode()) return fetchManifestPlaylist(count);
  return request<GalleryImage[]>(`/api/playlist?count=${count}`);
}

export function addImage(input: ImageInput): Promise<GalleryImage> {
  assertWritable();
  return request<GalleryImage>("/api/images", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

export interface UploadJob {
  /** Present when status is 'queued' or 'already_queued'. */
  job_id?: string;
  /**
   * 'queued' = new job, 'already_queued' = identical file still transcoding,
   * 'reused' = identical file already in the gallery (image is returned).
   */
  status: "queued" | "already_queued" | "reused";
  queued?: number;
  image?: GalleryImage;
}

export interface JobInfo {
  id: string;
  status: string;
  attempts: number;
  filename: string;
  progress: number;
  stage: string;
  resultSrc: string | null;
  error: string | null;
  durationMs?: number;
}

/** Poll the jobs table for transcode progress. */
export function fetchJobs(): Promise<{ jobs: JobInfo[]; avgDurationMs: number }> {
  if (isStaticManifestMode()) return Promise.resolve({ jobs: [], avgDurationMs: 0 });
  return request<{ jobs: JobInfo[]; avgDurationMs: number }>("/api/jobs");
}

export interface JobStatus {
  status: string;
  image: GalleryImage | null;
  error: string | null;
}

/** Poll the transcode job until it finishes. */
export function getJobStatus(id: string): Promise<JobStatus> {
  return request<JobStatus>(`/api/jobs/${encodeURIComponent(id)}`);
}

/** Upload returns immediately with a job id; transcode completes in the worker. */
export function uploadImage(input: UploadInput): Promise<UploadJob> {
  assertWritable();
  const form = new FormData();
  form.set("file", input.file);
  if (input.title) form.set("title", input.title);
  if (input.tags) form.set("tags", input.tags);

  return request<UploadJob>("/api/upload", {
    method: "POST",
    body: form,
  });
}

export function deleteImage(id: string): Promise<{ ok: boolean; id: string }> {
  assertWritable();
  return request<{ ok: boolean; id: string }>(`/api/images/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function updateImage(
  id: string,
  patch: { title?: string; description?: string; tags?: string[] | string },
): Promise<GalleryImage> {
  assertWritable();
  return request<GalleryImage>(`/api/images/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  });
}
