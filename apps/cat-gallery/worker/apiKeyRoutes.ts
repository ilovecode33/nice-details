import {
  API_KEY_MAX_EXPIRES_HOURS,
  API_KEY_MIN_EXPIRES_HOURS,
  createApiKey,
  isApiKeyScope,
  listApiKeys,
  revokeApiKey,
  type ApiKeyScope,
} from "./apiKeys";
import type { Env } from "./types";

/**
 * HTTP handlers for `/api/admin/api-keys` (mint/list/revoke). Authorization
 * (full-strength bearer/session only) is enforced by the router in
 * `index.ts`; these handlers only validate input and delegate to the
 * store in `apiKeys.ts`. The raw key is returned exactly once, by POST.
 */

const MAX_LABEL_LENGTH = 80;
const DEFAULT_EXPIRES_HOURS = 24 * 7;

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

export async function handleCreateApiKey(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return jsonError("expected JSON body", 400);

  const label = typeof body.label === "string" ? body.label.trim() : "";
  if (label.length > MAX_LABEL_LENGTH) {
    return jsonError(`label must be at most ${MAX_LABEL_LENGTH} characters`, 400);
  }

  const scope: ApiKeyScope =
    body.scope === undefined ? "upload" : isApiKeyScope(body.scope) ? body.scope : "upload";
  if (body.scope !== undefined && !isApiKeyScope(body.scope)) {
    return jsonError('scope must be "upload" or "manage"', 400);
  }

  const expiresInHours =
    body.expiresInHours === undefined ? DEFAULT_EXPIRES_HOURS : Number(body.expiresInHours);
  if (
    !Number.isInteger(expiresInHours) ||
    expiresInHours < API_KEY_MIN_EXPIRES_HOURS ||
    expiresInHours > API_KEY_MAX_EXPIRES_HOURS
  ) {
    return jsonError(
      `expiresInHours must be an integer between ${API_KEY_MIN_EXPIRES_HOURS} and ${API_KEY_MAX_EXPIRES_HOURS}`,
      400,
    );
  }

  const created = await createApiKey(env, { label, scope, expiresInHours });
  return Response.json(created, { status: 201 });
}

export async function handleListApiKeys(env: Env): Promise<Response> {
  return Response.json({ apiKeys: await listApiKeys(env) });
}

export async function handleRevokeApiKey(env: Env, id: string): Promise<Response> {
  const revoked = await revokeApiKey(env, id);
  if (!revoked) return jsonError("api key not found", 404);
  return Response.json({ ok: true });
}
