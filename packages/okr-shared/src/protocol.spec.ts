import { describe, expect, test } from "vitest";
import { MAX_MESSAGE_BYTES, ROOM_PATTERN } from "./protocol";

describe("protocol constants", () => {
  test("limits serialized relay payloads to 64 KB", () => {
    expect(MAX_MESSAGE_BYTES).toBe(64 * 1024);
  });

  test("validates URL-safe room identifiers of 16 to 64 characters", () => {
    expect(ROOM_PATTERN.test("AbCdEfGh_0123456")).toBe(true);
    expect(ROOM_PATTERN.test("short-room")).toBe(false);
    expect(ROOM_PATTERN.test("invalid room with spaces!")).toBe(false);
  });
});
