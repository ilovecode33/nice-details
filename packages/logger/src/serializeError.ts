import type { SerializedError } from "./types";

const MAX_CAUSE_DEPTH = 4;

/** Converts an `Error` or arbitrary thrown value into a plain, JSON-safe `SerializedError`. */
export function serializeError(value: unknown, depth = 0): SerializedError {
  if (value instanceof Error) {
    const serialized: SerializedError = {
      name: value.name || "Error",
      message: value.message || "",
    };
    if (typeof value.stack === "string" && value.stack.length > 0) {
      serialized.stack = value.stack;
    }
    const cause = (value as Error & { cause?: unknown }).cause;
    if (cause !== undefined && depth < MAX_CAUSE_DEPTH) {
      serialized.cause = serializeError(cause, depth + 1);
    }
    return serialized;
  }

  if (typeof value === "string") {
    return { name: "Error", message: value };
  }

  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    const name = typeof record.name === "string" && record.name ? record.name : "Error";
    const message = typeof record.message === "string" ? record.message : safeStringify(value);
    const serialized: SerializedError = { name, message };
    if (typeof record.stack === "string" && record.stack.length > 0) {
      serialized.stack = record.stack;
    }
    return serialized;
  }

  return { name: "Error", message: String(value) };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
