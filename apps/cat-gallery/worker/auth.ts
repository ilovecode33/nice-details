import type { Env } from "./types";

/** Constant-time string compare for the admin token. */
export function timingSafeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function presentedToken(request: Request): string | null {
  const authorization = request.headers.get("authorization") ?? "";
  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim() || null;
  }
  return request.headers.get("x-admin-token");
}

export function isAdminConfigured(env: Env): boolean {
  return Boolean(env.ADMIN_TOKEN);
}

/** Fail closed: without a configured token nobody is authorized. */
export function isAuthorized(request: Request, env: Env): boolean {
  if (!env.ADMIN_TOKEN) return false;
  const token = presentedToken(request);
  return token !== null && timingSafeEqual(token, env.ADMIN_TOKEN);
}
