const DEFAULT_REDACT_PATTERNS = [
  "password",
  "passwd",
  "secret",
  "token",
  "authorization",
  "cookie",
  "apikey",
  "api_key",
  "roomkey",
  "room_key",
  "privatekey",
  "private_key",
];

const MAX_DEPTH = 4;
const MAX_STRING_LENGTH = 500;
const REDACTED = "[REDACTED]";

function shouldRedactKey(key: string, extraPatterns: readonly string[]): boolean {
  const lower = key.toLowerCase();
  return (
    DEFAULT_REDACT_PATTERNS.some((pattern) => lower.includes(pattern)) ||
    extraPatterns.some((pattern) => lower.includes(pattern.toLowerCase()))
  );
}

function sanitizeValue(
  value: unknown,
  extraPatterns: readonly string[],
  seen: WeakSet<object>,
  depth: number,
): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > MAX_STRING_LENGTH ? `${value.slice(0, MAX_STRING_LENGTH)}…` : value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (typeof value !== "object") return String(value);

  if (seen.has(value)) return "[Circular]";
  if (depth >= MAX_DEPTH) return "[MaxDepth]";
  seen.add(value);

  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeValue(item, extraPatterns, seen, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    out[key] = shouldRedactKey(key, extraPatterns)
      ? REDACTED
      : sanitizeValue(entry, extraPatterns, seen, depth + 1);
  }
  return out;
}

/** Redacts sensitive keys, breaks circular references, and bounds string lengths. */
export function sanitizeContext(
  context: Record<string, unknown>,
  extraRedactKeys: readonly string[] = [],
): Record<string, unknown> {
  const seen = new WeakSet<object>();
  seen.add(context);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    out[key] = shouldRedactKey(key, extraRedactKeys)
      ? REDACTED
      : sanitizeValue(value, extraRedactKeys, seen, 1);
  }
  return out;
}
