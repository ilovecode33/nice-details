/**
 * Small HTTP helpers for the machine-readable surface: CORS for read-only
 * cross-origin agent/tool fetches, weak ETags (conditional GET -> 304), and
 * a consistent JSON error envelope. Bodies here are a few KB, so a fast
 * non-cryptographic hash is sufficient for cache validation.
 */
export const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "Accept, If-None-Match",
  "access-control-expose-headers": "ETag, Link",
};

export function etagFor(body: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < body.length; i++) {
    const ch = body.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `W/"${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}-${body.length}"`;
}

function ifNoneMatchMatches(header: string | null, etag: string): boolean {
  if (!header) return false;
  return header
    .split(",")
    .map((part) => part.trim())
    .some((part) => part === "*" || part === etag);
}

interface BodyResponseOptions {
  contentType: string;
  status?: number;
  headers?: Record<string, string>;
  /** When set, answer 304 for matching If-None-Match and drop the body for HEAD. */
  request?: Request;
}

export function bodyResponse(body: string, options: BodyResponseOptions): Response {
  const etag = etagFor(body);
  const headers = new Headers({
    ...CORS_HEADERS,
    "content-type": options.contentType,
    etag,
    ...options.headers,
  });
  if (options.request && ifNoneMatchMatches(options.request.headers.get("if-none-match"), etag)) {
    return new Response(null, { status: 304, headers });
  }
  if (options.request?.method === "HEAD") {
    headers.set("content-length", String(new TextEncoder().encode(body).byteLength));
    return new Response(null, { status: options.status ?? 200, headers });
  }
  return new Response(body, { status: options.status ?? 200, headers });
}

export function jsonBodyResponse(
  payload: unknown,
  options: Omit<BodyResponseOptions, "contentType"> & { contentType?: string },
): Response {
  return bodyResponse(JSON.stringify(payload), {
    ...options,
    contentType: options.contentType ?? "application/json; charset=utf-8",
  });
}

export interface ErrorEnvelope {
  error: { code: string; message: string };
  [key: string]: unknown;
}

export function errorEnvelope(
  code: string,
  message: string,
  extra?: Record<string, unknown>,
): ErrorEnvelope {
  return { error: { code, message }, ...extra };
}
