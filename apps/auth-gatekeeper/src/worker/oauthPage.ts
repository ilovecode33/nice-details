import type { ConsentDescription } from "@cloudflare/workers-oauth-provider";

/**
 * OAuth consent page for the portal authorization server (`/authorize`).
 *
 * Worker-served HTML (not the SPA): the flow enters from an MCP client's
 * browser redirect and must render before/without app assets. Facts come
 * from the provider library's `describeConsent()`; the form posts back
 * only the single-use `handle` from `beginConsent()` — the authorization
 * request itself stays server-side, so a forged form cannot approve a
 * different client or redirect URI. Every client-supplied string is
 * escaped: names and scopes originate from dynamic registration or a
 * Client ID Metadata Document and are attacker-controlled.
 */

const FALLBACK_SCOPES = ["upload", "manage", "offline_access"];

const SCOPE_DESCRIPTIONS: Record<string, string> = {
  upload: "Upload photos to the gallery (cat-gallery MCP).",
  manage:
    "Upload, list, edit, trash/restore photos, and change gallery settings (cat-gallery MCP).",
  offline_access: "Keep access when the client is closed (refresh token, 1 year).",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderConsentPage(details: ConsentDescription, handle: string): string {
  const name = escapeHtml(details.clientName);
  const offeredScopes = details.scope.length > 0 ? details.scope : FALLBACK_SCOPES;
  const scopeInputs = offeredScopes
    .map(
      (scope) =>
        `<label><input type="checkbox" name="scope" value="${escapeHtml(scope)}" checked> ` +
        `<strong>${escapeHtml(scope)}</strong> — ${escapeHtml(SCOPE_DESCRIPTIONS[scope] ?? "")}</label>`,
    )
    .join("\n        ");
  const publisher = details.clientDomain
    ? `<p>Published by <strong>${escapeHtml(details.clientDomain)}</strong>.</p>`
    : `<p class="muted">This app registered itself; its name is not verified.</p>`;
  const loopbackWarning = details.redirectIsLoopback
    ? `<p><strong>This sends access to an app on your computer.</strong> Continue only if you just started signing in from it.</p>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Authorize ${name} — ilovecode33 Auth</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #f6f4f1; color: #1c1917; }
  main { max-width: 28rem; margin: 4rem auto; padding: 0 1rem; }
  .card { background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 1.5rem; }
  h1 { font-size: 1.25rem; margin: 0 0 .5rem; }
  p { line-height: 1.5; }
  .muted { color: #78716c; font-size: .875rem; }
  fieldset { border: 1px solid #e7e5e4; border-radius: 12px; margin: 1rem 0; padding: 1rem; }
  legend { font-weight: 600; padding: 0 .25rem; }
  label { display: block; padding: .25rem 0; cursor: pointer; }
  .actions { display: flex; gap: .5rem; flex-wrap: wrap; }
  button { min-height: 44px; padding: 0 1.25rem; border-radius: 999px; border: 1px solid #d6d3d1; background: #fff; font-size: 1rem; cursor: pointer; }
  button.primary { background: #9a3412; border-color: #9a3412; color: #fff; font-weight: 600; }
  code { overflow-wrap: anywhere; }
</style>
</head>
<body>
<main>
  <div class="card">
    <h1>Allow ${name} to access your account?</h1>
    ${publisher}
    <p>Access will be sent to <strong>${escapeHtml(details.redirectHost)}</strong>.</p>
    ${loopbackWarning}
    <form method="post">
      <input type="hidden" name="handle" value="${escapeHtml(handle)}">
      <fieldset>
        <legend>Scopes being granted</legend>
        ${scopeInputs}
      </fieldset>
      <p class="muted">Manage or revoke this authorization any time from the <a href="/manage">management page</a> (Authorized apps). Nothing granted here can permanently delete data — that stays in each app, under its own sign-in.</p>
      <div class="actions">
        <button class="primary" type="submit" name="decision" value="approve">Allow</button>
        <button type="submit" name="decision" value="deny">Deny</button>
      </div>
    </form>
  </div>
</main>
</body>
</html>
`;
}
