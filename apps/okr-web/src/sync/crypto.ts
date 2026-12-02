import {
  EncryptedPayloadSchema,
  RoomKeySchema,
  ROOM_KEY_BYTES,
  base64UrlToBytes,
  bytesToBase64Url,
} from "@ilovecode33/okr-shared";
import type { EncryptedPayload } from "@ilovecode33/okr-shared/protocol";

export { ROOM_KEY_BYTES, RoomKeySchema, EncryptedPayloadSchema, type EncryptedPayload };

/** Creates a 256-bit AES-GCM room key. */
export function createRoomKey(): string {
  const bytes = new Uint8Array(ROOM_KEY_BYTES);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export function isRoomKey(value: string): boolean {
  return RoomKeySchema.safeParse(value).success;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export async function importRoomKey(key: string): Promise<CryptoKey> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Web Crypto is not available in this browser");
  }
  if (!isRoomKey(key)) throw new Error("Invalid room key");
  return crypto.subtle.importKey(
    "raw",
    toArrayBuffer(base64UrlToBytes(key)),
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptState(key: CryptoKey, state: unknown): Promise<EncryptedPayload> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(new TextEncoder().encode(JSON.stringify(state))),
  );
  return {
    iv: bytesToBase64Url(iv),
    data: bytesToBase64Url(new Uint8Array(data)),
  };
}

export async function decryptState(key: CryptoKey, payload: EncryptedPayload): Promise<unknown> {
  const data = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(base64UrlToBytes(payload.iv)),
    },
    key,
    toArrayBuffer(base64UrlToBytes(payload.data)),
  );
  return JSON.parse(new TextDecoder().decode(data));
}

export function isEncryptedPayload(value: unknown): value is EncryptedPayload {
  return EncryptedPayloadSchema.safeParse(value).success;
}
