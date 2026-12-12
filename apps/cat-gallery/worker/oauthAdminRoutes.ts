import { listOAuthGrants, revokeOAuthGrant } from "./oauthStore";
import type { Env } from "./types";

/**
 * Admin handlers for OAuth grants (`/api/admin/oauth/grants`) — the
 * "Authorized apps" management surface. Authorization (full-strength
 * bearer/session ONLY) is enforced by the router in `index.ts`, like
 * API-key management: an OAuth token or ephemeral key must never be
 * able to list or revoke other grants.
 */

export async function handleListOAuthGrants(env: Env): Promise<Response> {
  return Response.json({ grants: await listOAuthGrants(env) });
}

export async function handleRevokeOAuthGrant(env: Env, id: string): Promise<Response> {
  const revoked = await revokeOAuthGrant(env, id);
  if (!revoked) {
    return Response.json({ error: "grant not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
