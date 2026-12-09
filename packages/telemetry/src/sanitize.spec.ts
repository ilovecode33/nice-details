import { describe, expect, test } from "vitest";
import { sanitizeContext } from "./sanitize";

describe("sanitizeContext", () => {
  test("redacts default and custom sensitive keys recursively", () => {
    const result = sanitizeContext(
      {
        roomId: "r1",
        roomKey: "super-secret",
        nested: {
          authorization: "Bearer abc",
          api_key: "phc_123",
          customField: "keep",
          emailAddress: "user@example.com",
        },
      },
      ["email"],
    );
    expect(result).toEqual({
      roomId: "r1",
      roomKey: "[REDACTED]",
      nested: {
        authorization: "[REDACTED]",
        api_key: "[REDACTED]",
        customField: "keep",
        emailAddress: "[REDACTED]",
      },
    });
  });

  test("handles circular references, deep nesting, arrays, bigint, and long strings", () => {
    const circular: Record<string, unknown> = { ok: true };
    circular.self = circular;
    const longText = "x".repeat(600);
    const result = sanitizeContext({
      circular,
      longText,
      big: 99n,
      list: [1, "two", { deep: { deeper: { deepest: "hidden" } } }],
    });

    expect((result.circular as Record<string, unknown>).self).toBe("[Circular]");
    expect(String(result.longText)).toHaveLength(501);
    expect(result.big).toBe("99");
    expect(Array.isArray(result.list)).toBe(true);
  });
});
