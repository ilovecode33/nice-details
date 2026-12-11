import encode from "@jsquash/webp/encode.js";

/**
 * Dedicated worker that encodes variants with the WASM libwebp codec
 * (@jsquash/webp). Encoding runs off the main thread, and shipping the
 * codec ourselves makes WebP output work in browsers whose canvas has
 * no WebP encoder at all (Safari silently falls back to PNG there).
 * The main thread transfers each ImageData buffer (zero-copy); this
 * worker answers with the encoded Blob keyed by request id.
 */
interface EncodeRequest {
  id: number;
  quality: number;
  imageData: ImageData;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<EncodeRequest>) => void) | null;
  postMessage: (message: unknown) => void;
};

scope.onmessage = async (event) => {
  const { id, quality, imageData } = event.data;
  try {
    const buffer = await encode(imageData, { quality });
    scope.postMessage({ id, ok: true, blob: new Blob([buffer], { type: "image/webp" }) });
  } catch (error) {
    scope.postMessage({
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
