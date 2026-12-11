import { createSession, isSecureRequest, sessionCookie } from "./session";
import type { Env } from "./types";

/**
 * Auth-gatekeeper return endpoint (`GET /auth/callback?code&return_to`).
 * The code is a one-time, 2-minute code issued by the portal after a
 * passkey/recovery-token login there. This Worker exchanges it
 * server-to-server (shared client secret), then mints its own HttpOnly
 * session cookie and redirects to the validated relative return path.
 * Passkey material never reaches this app.
 */
export const GATEKEEPER_APP_ID = "cat-gallery";

/**
 * Resolve the gatekeeper portal URL for THIS deployment. First principles:
 * the pairing between gallery and gatekeeper is a per-environment property,
 * not a source constant. An explicit `AUTH_GATEKEEPER_URL` (injected by the
 * deploy workflow / local `.dev.vars` for the environment being deployed)
 * wins; otherwise, on a workers.dev hostname, the portal is the sibling
 * worker (`cat-gallery.<sub>.workers.dev` → `auth-gatekeeper.<sub>.workers.dev`),
 * so preview/production deployments pair with their sibling automatically.
 * Non-workers.dev hosts (custom domains, localhost) require the explicit var.
 */
export function resolveGatekeeperUrl(request: Request, env: Env): string | undefined {
  const configured = env.AUTH_GATEKEEPER_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  const derived = deriveWorkersDevSibling(new URL(request.url).hostname);
  return derived ? `https://${derived}` : undefined;
}

export function deriveWorkersDevSibling(hostname: string): string | undefined {
  const labels = hostname.split(".");
  if (labels.length < 3 || labels.at(-2) !== "workers" || labels.at(-1) !== "dev") {
    return undefined;
  }
  // Matches production (`cat-gallery`) and preview (`cat-gallery-preview`)
  // worker labels, mapping each to its gatekeeper counterpart.
  const workerIndex = labels.findIndex(
    (label) => label === "cat-gallery" || label.startsWith("cat-gallery-"),
  );
  if (workerIndex === -1) return undefined;
  labels[workerIndex] = labels[workerIndex].replace("cat-gallery", "auth-gatekeeper");
  return labels.join(".");
}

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
  const portalUrl = resolveGatekeeperUrl(request, env);
  const isLocalPortal = portalUrl
    ? /(^|\/\/)(localhost|127\.0\.0\.1)(:|\/|$)/.test(portalUrl)
    : false;

  if (!env.AUTH_GATEKEEPER_CLIENT_SECRET || (!env.AUTH_GATEKEEPER && !portalUrl)) {
    return Response.json(
      {
        error: "auth_not_configured",
        hint: "bind the AUTH_GATEKEEPER service or set AUTH_GATEKEEPER_URL, plus the AUTH_GATEKEEPER_CLIENT_SECRET secret",
      },
      { status: 503 },
    );
  }
  if (!code) return exchangeFailed(400);

  // Prefer the service-binding RPC: fetching another Worker's public
  // workers.dev URL from a Worker is blocked by Cloudflare's loop
  // protection (the request never reaches the portal — observed in
  // preview tail logs). Public-URL fetch remains for local dev, where the
  // gatekeeper runs on localhost via `wrangler dev`.
  let exchanged: { ok: boolean } | null = null;
  if (env.AUTH_GATEKEEPER && !isLocalPortal) {
    try {
      exchanged = await env.AUTH_GATEKEEPER.exchangeCode({
        appId: GATEKEEPER_APP_ID,
        code,
        clientSecret: env.AUTH_GATEKEEPER_CLIENT_SECRET,
      });
    } catch {
      return exchangeFailed(502);
    }
  } else {
    let exchange: Response;
    try {
      exchange = await fetch(`${portalUrl}/api/gatekeeper/exchange`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          appId: GATEKEEPER_APP_ID,
          code,
          clientSecret: env.AUTH_GATEKEEPER_CLIENT_SECRET,
        }),
      });
    } catch {
      return exchangeFailed(502);
    }
    exchanged = { ok: exchange.ok };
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
