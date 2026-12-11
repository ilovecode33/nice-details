import { describe, expect, it, vi } from "vitest";
import { encodeWebp, type EncodeWorkerLike } from "./webpEncoder";

function fakeImageData(): ImageData {
  return {
    data: new Uint8ClampedArray([255, 0, 0, 255]),
    width: 1,
    height: 1,
    colorSpace: "srgb",
  } as ImageData;
}

interface FakeRequest {
  id: number;
  quality: number;
  imageData: ImageData;
}

/** Minimal Worker stand-in that replies through the registered message listener. */
class FakeWorker implements EncodeWorkerLike {
  readonly requests: FakeRequest[] = [];
  readonly transferLists: unknown[][] = [];
  private readonly listeners = new Map<string, ((event: { data: unknown }) => void)[]>();

  constructor(
    private readonly reply: (request: FakeRequest) => { ok: boolean; blob?: Blob; error?: string },
  ) {}

  postMessage(message: unknown, transfer?: unknown[]): void {
    const request = message as FakeRequest;
    this.requests.push(request);
    this.transferLists.push(transfer ?? []);
    const response = this.reply(request);
    queueMicrotask(() => {
      for (const listener of this.listeners.get("message") ?? []) {
        listener({ data: { id: request.id, ...response } });
      }
    });
  }

  addEventListener(type: string, listener: (event: { data: unknown }) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, listener: (event: { data: unknown }) => void): void {
    const list = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      list.filter((candidate) => candidate !== listener),
    );
  }
}

const webpBlob = (label: string) => new Blob([label], { type: "image/webp" });

describe("encodeWebp", () => {
  it("prefers the worker encoder and transfers the pixel buffer", async () => {
    const worker = new FakeWorker(() => ({ ok: true, blob: webpBlob("from-worker") }));
    const wasmEncode = vi.fn(async () => new ArrayBuffer(0));

    const blob = await encodeWebp(fakeImageData, 80, { worker, wasmEncode });

    expect(blob.type).toBe("image/webp");
    await expect(blob.text()).resolves.toBe("from-worker");
    expect(wasmEncode).not.toHaveBeenCalled();
    expect(worker.requests).toHaveLength(1);
    expect(worker.requests[0].quality).toBe(80);
    expect(worker.transferLists[0]).toHaveLength(1);
  });

  it("falls back to the main-thread WASM codec when the worker reports failure", async () => {
    const worker = new FakeWorker(() => ({ ok: false, error: "codec exploded" }));
    const wasmEncode = vi.fn(async () => new TextEncoder().encode("RIFF-webp").buffer);
    const createImageData = vi.fn(fakeImageData);

    const blob = await encodeWebp(createImageData, 75, { worker, wasmEncode });

    await expect(blob.text()).resolves.toBe("RIFF-webp");
    expect(wasmEncode).toHaveBeenCalledTimes(1);
    // Worker attempt detached its buffer, so the fallback must re-materialize.
    expect(createImageData).toHaveBeenCalledTimes(2);
  });

  it("falls back when posting to the worker throws", async () => {
    const worker = new FakeWorker(() => ({ ok: true, blob: webpBlob("unused") }));
    worker.postMessage = () => {
      throw new Error("worker unavailable");
    };
    const wasmEncode = vi.fn(async () => new TextEncoder().encode("main-wasm").buffer);

    const blob = await encodeWebp(fakeImageData, 85, { worker, wasmEncode });

    await expect(blob.text()).resolves.toBe("main-wasm");
  });

  it("skips the worker when deps.worker is null and propagates WASM failure", async () => {
    const wasmEncode = vi.fn(async () => {
      throw new Error("wasm broken");
    });

    await expect(encodeWebp(fakeImageData, 80, { worker: null, wasmEncode })).rejects.toThrow(
      "wasm broken",
    );
  });
});
