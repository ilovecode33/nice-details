import { describe, expect, test } from "vitest";
import {
  EncryptedPayloadSchema,
  RealtimePeerSchema,
  RealtimeStateMetaSchema,
  RealtimeStatusSchema,
  RoomKeySchema,
  StoredSyncRoomSchema,
  StoredViewSchema,
  SyncTargetSchema,
  base64UrlToBytes,
  bytesToBase64Url,
} from "./syncSchemas";

describe("syncSchemas", () => {
  test("round-trips base64url encoding and validates 32-byte room keys", () => {
    const bytes = new Uint8Array(32).map((_, idx) => idx + 1);
    const encoded = bytesToBase64Url(bytes);
    expect(base64UrlToBytes(encoded)).toEqual(bytes);
    expect(RoomKeySchema.safeParse(encoded).success).toBe(true);
    expect(RoomKeySchema.safeParse("too-short").success).toBe(false);
  });

  test("validates sync targets, room records, and view filters", () => {
    const key = bytesToBase64Url(new Uint8Array(32).fill(7));
    expect(SyncTargetSchema.safeParse({ room: "abcdefghijklmnop", key }).success).toBe(true);
    expect(
      StoredSyncRoomSchema.safeParse({ room: "abcdefghijklmnop", role: "host", key }).success,
    ).toBe(true);
    expect(StoredViewSchema.safeParse({ period: "all", sort: "updated" }).success).toBe(true);
    expect(StoredViewSchema.safeParse({ period: "2026 Q4", sort: "progress" }).success).toBe(true);
    expect(StoredViewSchema.safeParse({ period: "invalid", sort: "updated" }).success).toBe(false);
    expect(EncryptedPayloadSchema.safeParse({ iv: "a", data: "b" }).success).toBe(true);
    expect(RealtimePeerSchema.safeParse({ id: "1", device: "Mac" }).success).toBe(true);
    expect(RealtimeStatusSchema.safeParse("connected").success).toBe(true);
    expect(RealtimeStateMetaSchema.safeParse({ revision: 1, updatedAt: null }).success).toBe(true);
  });
});
