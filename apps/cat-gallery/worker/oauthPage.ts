/**
 * OAuth consent page (`GET /oauth/authorize` while signed in).
 *
 * A tiny Worker-served HTML form — deliberately not part of the SPA: the
 * authorization flow enters from an MCP client's browser redirect, must
 * work before/without app assets, and posts back to the same endpoint.
 * The user picks the scope being granted (`upload` default, `manage`
 * when requested) and approves or denies; all authorize parameters ride
 * along as hidden fields and are fully re-validated on POST. Every
 * interpolated value is HTML-escaped (client names and redirect URIs
 * are client-supplied strings).
 */

export interface ConsentPageInput {
  clientName: string;
  clientId: string;
  redirectUri: string;
  requestedScope: string;
  selectedScope: "upload" | "manage";
  state: string | null;
  codeChallenge: string;
  codeChallengeMethod: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hidden(name: string, value: string): string {
  return `<input type="hidden" name="${name}" value="${escapeHtml(value)}">`;
}

const SCOPE_DESCRIPTIONS: Record<"upload" | "manage", string> = {
  upload: "Upload photos only. Cannot list, edit, or delete anything.",
  manage:
    "Upload, list, edit titles/tags, move photos to trash or restore them, and change gallery settings. Cannot permanently delete or manage credentials.",
};

export function renderConsentPage(input: ConsentPageInput): string {
  const clientLabel = input.clientName || input.clientId;
  const checked = (scope: "upload" | "manage") => (input.selectedScope === scope ? " checked" : "");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Authorize ${escapeHtml(clientLabel)} — Cat Gallery</title>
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
    <h1>Authorize ${escapeHtml(clientLabel)}</h1>
    <p><strong>${escapeHtml(clientLabel)}</strong> is asking for access to the Cat Gallery admin API (the MCP endpoint on this site).</p>
    <p class="muted">Redirect target: <code>${escapeHtml(input.redirectUri)}</code></p>
    <form method="post" action="/oauth/authorize">
      ${hidden("response_type", "code")}
      ${hidden("client_id", input.clientId)}
      ${hidden("redirect_uri", input.redirectUri)}
      ${hidden("state", input.state ?? "")}
      ${hidden("code_challenge", input.codeChallenge)}
      ${hidden("code_challenge_method", input.codeChallengeMethod)}
      <fieldset>
        <legend>Scope being granted</legend>
        <label><input type="radio" name="consent_scope" value="upload"${checked("upload")}> Upload only — ${escapeHtml(SCOPE_DESCRIPTIONS.upload)}</label>
        <label><input type="radio" name="consent_scope" value="manage"${checked("manage")}> Manage — ${escapeHtml(SCOPE_DESCRIPTIONS.manage)}</label>
      </fieldset>
      <p class="muted">You can revoke this authorization any time from Cat Gallery /admin → Authorized apps. Tokens expire on their own schedule; nothing is permanently deletable through this grant.</p>
      <div class="actions">
        <button class="primary" type="submit" name="decision" value="approve">Authorize</button>
        <button type="submit" name="decision" value="deny">Deny</button>
      </div>
    </form>
  </div>
</main>
</body>
</html>
`;
}
