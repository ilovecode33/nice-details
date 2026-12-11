/**
 * WebP encoding entry point with graceful degradation:
 *
 * 1. the dedicated encode worker (WASM libwebp off the main thread),
 * 2. the same WASM codec on the main thread,
 * 3. (handled by the caller) the browser's native canvas encoder.
 *
 * Step 2 exists for Safari, which has no canvas WebP encoder at all
 * (`canvas.toBlob("image/webp")` silently returns PNG there) — the
 * shipped WASM codec encodes identically in every browser.
 *
 * `createImageData` is a factory, not a value: the worker path
 * transfers (detaches) the pixel buffer, so a fallback attempt must
 * materialize a fresh copy from the retained canvas.
 */
export interface EncodeWorkerLike {
  postMessage(message: unknown, transfer?: unknown[]): void;
  addEventListener(type: string, listener: (event: { data: unknown }) => void): void;
  removeEventListener(type: string, listener: (event: { data: unknown }) => void): void;
}

export interface WebpEncodeDeps {
  /** Override the shared worker; pass `null` to skip the worker path. */
  worker?: EncodeWorkerLike | null;
  /** Override the main-thread WASM encoder (tests). */
  wasmEncode?: (imageData: ImageData, quality: number) => Promise<ArrayBuffer>;
}

interface WorkerResponse {
  id: number;
  ok: boolean;
  blob?: Blob;
  error?: string;
}

const pending = new Map<
  number,
  { resolve: (blob: Blob) => void; reject: (error: Error) => void }
>();
let nextId = 1;
let sharedWorker: EncodeWorkerLike | null | undefined;
let sharedWorkerBroken = false;

function onWorkerMessage(event: { data: unknown }): void {
  const response = event.data as WorkerResponse;
  const entry = pending.get(response.id);
  if (!entry) return;
  pending.delete(response.id);
  if (response.ok && response.blob) {
    entry.resolve(response.blob);
  } else {
    entry.reject(new Error(response.error ?? "webp encode worker failed"));
  }
}

const listenedWorkers = new WeakSet<EncodeWorkerLike>();

/** Attach the shared response dispatcher to a worker exactly once. */
function ensureMessageListener(worker: EncodeWorkerLike): void {
  if (listenedWorkers.has(worker)) return;
  listenedWorkers.add(worker);
  worker.addEventListener("message", onWorkerMessage);
}

function onWorkerError(): void {
  sharedWorkerBroken = true;
  for (const entry of pending.values()) entry.reject(new Error("webp encode worker crashed"));
  pending.clear();
}

function defaultWorker(): EncodeWorkerLike | null {
  if (sharedWorkerBroken) return null;
  if (sharedWorker !== undefined) return sharedWorker;
  try {
    if (typeof Worker === "undefined") {
      sharedWorker = null;
      return null;
    }
    const worker = new Worker(new URL("./webpEncodeWorker.ts", import.meta.url), {
      type: "module",
    }) as unknown as EncodeWorkerLike;
    worker.addEventListener("error", onWorkerError);
    sharedWorker = worker;
    return worker;
  } catch {
    sharedWorkerBroken = true;
    sharedWorker = null;
    return null;
  }
}

function workerEncode(
  worker: EncodeWorkerLike,
  imageData: ImageData,
  quality: number,
): Promise<Blob> {
  ensureMessageListener(worker);
  return new Promise<Blob>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    try {
      worker.postMessage({ id, quality, imageData }, [imageData.data.buffer]);
    } catch (error) {
      pending.delete(id);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

async function defaultWasmEncode(imageData: ImageData, quality: number): Promise<ArrayBuffer> {
  const { default: encode } = await import("@jsquash/webp/encode.js");
  return encode(imageData, { quality });
}

/**
 * Encode one variant to a WebP Blob. Throws when both the worker and
 * main-thread WASM paths fail, so the caller can try the native canvas
 * encoder before giving up with a localized error.
 */
export async function encodeWebp(
  createImageData: () => ImageData,
  quality: number,
  deps: WebpEncodeDeps = {},
): Promise<Blob> {
  const worker = "worker" in deps ? deps.worker : defaultWorker();
  if (worker) {
    try {
      return await workerEncode(worker, createImageData(), quality);
    } catch {
      // fall through to the main-thread codec with a fresh pixel buffer
    }
  }
  const wasmEncode = deps.wasmEncode ?? defaultWasmEncode;
  const buffer = await wasmEncode(createImageData(), quality);
  return new Blob([buffer], { type: "image/webp" });
}
