import { SyncTargetSchema, type SyncTarget } from "@ilovecode33/okr-shared";

/** Creates a URL-safe room id. */
export function createRoomId(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/** Builds the link encoded in the host QR; the key stays in the fragment. */
export function buildSyncUrl(appUrl: string, room: string, key: string): string {
  const url = new URL(appUrl);
  url.hash = new URLSearchParams({ sync: room, key }).toString();
  return url.toString();
}

/** Reads the room and encryption key from a sync link. */
export function parseSyncLink(value: string): SyncTarget | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    const parsed = SyncTargetSchema.safeParse({
      room: hash.get("sync") ?? url.searchParams.get("sync"),
      key: hash.get("key") ?? url.searchParams.get("key"),
    });
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Converts the Worker base URL to its WebSocket endpoint. */
export function syncSocketUrl(baseUrl: string, room: string): string {
  const url = new URL("/ws", baseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("room", room);
  return url.toString();
}
