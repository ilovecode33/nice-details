import { describe, expect, test } from "vitest";
import {
  MAX_MESSAGE_BYTES,
  isAllowedOrigin,
  parseClientMessage,
  parseConnection,
  parseRoom,
} from "./protocol";

const room = "abcdefghijklmnopqrstuvwx";

describe("okr realtime protocol", () => {
  test("validates rooms and origins", () => {
    expect(parseRoom(room)).toBe(room);
    expect(parseRoom("short")).toBeNull();
    expect(parseConnection(new URL(`https://relay.test/ws?room=${room}`))).toEqual({ room });
    expect(isAllowedOrigin("https://okr.ilovecode33.fyi")).toBe(true);
    expect(isAllowedOrigin("https://pr-21.ilovecode33-okr-web.pages.dev")).toBe(true);
    expect(isAllowedOrigin("http://localhost:3201")).toBe(true);
    expect(isAllowedOrigin("https://example.com")).toBe(false);
  });

  test("accepts hello, state, and ping messages", () => {
    expect(parseClientMessage(JSON.stringify({ type: "hello", device: "Mac" }))).toEqual({
      type: "hello",
      device: "Mac",
    });
    expect(
      parseClientMessage(
        JSON.stringify({
          type: "state",
          payload: { iv: "iv-value", data: "ciphertext" },
        }),
      ),
    ).toEqual({
      type: "state",
      payload: { iv: "iv-value", data: "ciphertext" },
    });
    expect(parseClientMessage(JSON.stringify({ type: "state", payload: {} }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: "ping" }))).toEqual({
      type: "ping",
    });
    expect(parseClientMessage("not json")).toBeNull();
  });

  test("rejects missing origins, invalid connections, oversized payloads, and malformed frames", () => {
    expect(isAllowedOrigin(null)).toBe(false);
    expect(parseConnection(new URL("https://relay.test/ws?room=bad"))).toBeNull();
    expect(parseClientMessage("x".repeat(MAX_MESSAGE_BYTES + 1))).toBeNull();
    expect(parseClientMessage("null")).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: "hello", device: "   " }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: "hello", device: 42 }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: "state", payload: [] }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: "unknown" }))).toBeNull();
  });
});
