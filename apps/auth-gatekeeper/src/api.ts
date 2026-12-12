/**
 * Portal API client (same-origin Worker API). Errors surface the server's
 * `{error}` code as the Error message for display.
 */

export interface CredentialInfo {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
  transports: string[];
}

async function portalRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...init, credentials: "same-origin" });
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    throw new Error(
      data && typeof data.error === "string" ? data.error : `http_${response.status}`,
    );
  }
  return data as T;
}

function postJson(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  return portalRequest(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

/**
 * Actively end the portal session server-side (revokes the session row
 * and clears the cookie). App sessions minted via handoff codes are
 * separate cookies on the apps' own origins and are NOT affected —
 * signing out of an app remains that app's own action.
 */
export async function logoutPortal(): Promise<void> {
  await portalRequest("/api/auth/logout", { method: "POST" });
}

/** True when a valid portal management session cookie is present. */
export async function fetchMe(): Promise<boolean> {
  try {
    await portalRequest("/api/me");
    return true;
  } catch {
    return false;
  }
}

export function passkeyLoginOptions(): Promise<Record<string, unknown>> {
  return portalRequest("/api/passkey/login/options");
}

export function passkeyLoginVerify(body: {
  app: string | null;
  returnTo: string;
  challenge: string;
  response: Record<string, unknown>;
}): Promise<{ redirect?: string; authenticated?: boolean }> {
  return postJson("/api/passkey/login/verify", body);
}

export function tokenLogin(
  token: string,
  app: string | null,
  returnTo: string,
): Promise<{ redirect?: string; authenticated?: boolean }> {
  return postJson("/api/auth/token", { token, app, returnTo });
}

export function continueToApp(
  app: string,
  returnTo: string,
): Promise<{ redirect?: string; authenticated?: boolean }> {
  return postJson("/api/auth/continue", { app, returnTo });
}

export function registerOptions(): Promise<Record<string, unknown>> {
  return portalRequest("/api/passkey/register/options");
}

export function registerVerify(body: {
  challenge: string;
  label: string;
  response: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  return postJson("/api/passkey/register/verify", body);
}

export async function listPasskeys(): Promise<CredentialInfo[]> {
  const data = await portalRequest<{ credentials: CredentialInfo[] }>("/api/passkeys");
  return data.credentials;
}

export async function revokePasskey(id: string): Promise<void> {
  await portalRequest(`/api/passkeys/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** One OAuth authorization granted by the portal owner (see worker/oauth.ts). */
export interface OAuthGrantInfo {
  id: string;
  clientId: string;
  clientName: string;
  scope: string[];
  createdAt: number;
  expiresAt: number | null;
  resource: string | null;
}

export async function listOAuthGrants(): Promise<OAuthGrantInfo[]> {
  const data = await portalRequest<{ grants: OAuthGrantInfo[] }>("/api/oauth/grants");
  return data.grants;
}

/** Revoke one grant: all its access/refresh tokens die immediately. */
export async function revokeOAuthGrant(id: string): Promise<void> {
  await portalRequest(`/api/oauth/grants/${encodeURIComponent(id)}`, { method: "DELETE" });
}
