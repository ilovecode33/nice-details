import { describe, expect, test } from "vitest";
import { serializeError } from "./serializeError";

describe("serializeError", () => {
  test("serializes Error instances with stack and nested cause chain", () => {
    const root = new TypeError("Bad payload");
    const outer = new Error("Sync failed", { cause: root });
    const result = serializeError(outer);
    expect(result.name).toBe("Error");
    expect(result.message).toBe("Sync failed");
    expect(result.stack).toContain("Sync failed");
    expect(result.cause?.name).toBe("TypeError");
    expect(result.cause?.message).toBe("Bad payload");
  });

  test("serializes strings, plain error-like objects, circular objects, and primitives", () => {
    expect(serializeError("Timeout")).toEqual({ name: "Error", message: "Timeout" });
    expect(serializeError({ name: "HttpError", message: "502", stack: "at fetch" })).toEqual({
      name: "HttpError",
      message: "502",
      stack: "at fetch",
    });
    expect(serializeError({ code: 500 })).toEqual({ name: "Error", message: '{"code":500}' });

    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(serializeError(circular).message).toBe("[object Object]");
    expect(serializeError(42)).toEqual({ name: "Error", message: "42" });
  });
});
