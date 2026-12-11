import { createSession, isSecureRequest, sessionCookie } from "./session";
import type { Env } from "./types";

/**
 * Auth-gatekeeper return endpoint (`GET /auth/callback?code&return_to`).
 * The code is a one-time, 2-minute code issued by the portal after a
 * passkey/recovery-token login there. This Worker exchanges it over the
 * AUTH_GATEKEEPER service binding (RPC — fetching the portal's public
 * workers.dev URL from here is blocked by Cloudflare's loop protection),
 * then mints its own HttpOnly session cookie and redirects to the
 * validated relative return path. Passkey material never reaches this app.
 */
export const GATEKEEPER_APP_ID = "cat-gallery";

export function validateReturnTo(raw: string | null, fallback = "/admin"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (raw.length > 512) return fallback;
  return raw;
}

function exchangeFailed(status = 401): Response {
  return Response.json({ error: "exchange_failed" }, { status });
}

export async function handleAuthCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnTo = validateReturnTo(url.searchParams.get("return_to"));

  if (!env.AUTH_GATEKEEPER_CLIENT_SECRET || !env.AUTH_GATEKEEPER) {
    return Response.json(
      {
        error: "auth_not_configured",
        hint: "bind the AUTH_GATEKEEPER service and set the AUTH_GATEKEEPER_CLIENT_SECRET secret",
      },
      { status: 503 },
    );
  }
  if (!code) return exchangeFailed(400);

  let exchanged: { ok: boolean } | null = null;
  try {
    exchanged = await env.AUTH_GATEKEEPER.exchangeCode({
      appId: GATEKEEPER_APP_ID,
      code,
      clientSecret: env.AUTH_GATEKEEPER_CLIENT_SECRET,
    });
  } catch {
    return exchangeFailed(502);
  }
  if (!exchanged?.ok) return exchangeFailed();

  const token = await createSession(env);
  return new Response(null, {
    status: 302,
    headers: {
      location: new URL(returnTo, url.origin).toString(),
      "set-cookie": sessionCookie(token, isSecureRequest(request)),
    },
  });
}
