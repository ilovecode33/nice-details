import { z } from "zod";
import { ROOM_PATTERN } from "./protocol";
import { ObjectiveSortSchema } from "./types";

export const ROOM_KEY_BYTES = 32;
export const ROOM_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const VIEW_PERIOD_PATTERN = /^(all|\d{4} Q[1-4])$/;

/** Encodes raw bytes as URL-safe base64 without padding. */
export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/** Decodes URL-safe base64 (with or without padding) into bytes. */
export function base64UrlToBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** Validated 256-bit AES-GCM room key string. */
export const RoomKeySchema = z
  .string()
  .regex(ROOM_KEY_PATTERN)
  .refine(
    (value) => ROOM_KEY_PATTERN.test(value) && base64UrlToBytes(value).length === ROOM_KEY_BYTES,
  );

/** Encrypted state envelope exchanged over WebSocket sync rooms. */
export const EncryptedPayloadSchema = z.object({
  iv: z.string(),
  data: z.string(),
});

/** Validated realtime connection status values. */
export const RealtimeStatusSchema = z.enum([
  "connecting",
  "connected",
  "reconnecting",
  "closed",
  "failed",
]);
export type RealtimeStatus = z.infer<typeof RealtimeStatusSchema>;

/** Validated peer metadata reported by the realtime room. */
export const RealtimePeerSchema = z.object({
  id: z.string(),
  device: z.string(),
});

/** Validated room link target parsed from a URL fragment. */
export const SyncTargetSchema = z.object({
  room: z.string().regex(ROOM_PATTERN),
  key: RoomKeySchema,
});
export type SyncTarget = z.infer<typeof SyncTargetSchema>;

/** Versioned metadata accompanying synced state broadcasts. */
export const RealtimeStateMetaSchema = z.object({
  revision: z.number(),
  updatedAt: z.string().nullable(),
});
export type RealtimeStateMeta = z.infer<typeof RealtimeStateMetaSchema>;

/** Last room used by realtime sync, stored locally in IndexedDB. */
export const StoredSyncRoomSchema = z.object({
  room: z.string().regex(ROOM_PATTERN),
  role: z.enum(["host", "join"]),
  key: RoomKeySchema,
});
export type StoredSyncRoom = z.infer<typeof StoredSyncRoomSchema>;

/** Period and sort filters persisted across sessions. */
export const StoredViewSchema = z.object({
  period: z.string().regex(VIEW_PERIOD_PATTERN),
  sort: ObjectiveSortSchema,
});
export type StoredView = z.infer<typeof StoredViewSchema>;
