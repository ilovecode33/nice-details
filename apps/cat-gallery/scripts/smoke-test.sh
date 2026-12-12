#!/usr/bin/env bash
# Local/CI smoke test for the cat-gallery Worker closed loop.
#
# Starts `cf dev` for BOTH the auth gatekeeper portal (apps/auth-gatekeeper,
# Vite + Cloudflare plugin on :3204) and cat-gallery (:3203) against
# throwaway .dev.vars + local D1 simulations, then exercises the real flows
# end to end: 401 without a token, portal recovery-token login -> one-time
# code -> cat callback session cookie over the service binding (+ code-reuse
# rejection), token->session exchange and logout, bulk-script upload via
# --api, D1-generated manifest, /v1/* variant serving, dedupe, wrong-token
# rejection, PATCH + settings, and the trash -> restore -> purge lifecycle.
# Real passkey ceremonies need a physical authenticator and are covered by
# unit tests + manual testing; here the portal's passkey options endpoint is
# asserted reachable. Requires bun on PATH. Exits non-zero on the first
# failed assertion. Pre-existing .dev.vars files (both apps) are restored.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
PORT="${SMOKE_PORT:-3203}"
PORTAL_PORT="${SMOKE_PORTAL_PORT:-3204}"
BASE="http://localhost:${PORT}"
PORTAL_BASE="http://localhost:${PORTAL_PORT}"
PORTAL_DIR="../auth-gatekeeper"
TOKEN="smoke-token"
PORTAL_TOKEN="smoke-recovery-token"
CLIENT_SECRET="smoke-client-secret"
# Local D1 ids must match cloudflare.config.ts bindings (default/prod mode).
CAT_DB_ID="99c4f5c9-9660-4b1f-9465-68cf8f4bd056"
PORTAL_DB_ID="d5a595bc-03cb-488e-8249-07428855b133"
WORKDIR="$(mktemp -d)"
DEV_VARS_BACKUP=""
PORTAL_DEV_VARS_BACKUP=""
SERVER_PID=""
PORTAL_PID=""

cleanup() {
  if [ -n "${SERVER_PID}" ]; then
    kill "${SERVER_PID}" 2>/dev/null || true
  fi
  if [ -n "${PORTAL_PID}" ]; then
    kill "${PORTAL_PID}" 2>/dev/null || true
  fi
  # cf dev spawns vite/miniflare children; make sure both ports are free.
  pkill -f "cf dev" 2>/dev/null || true
  if command -v lsof >/dev/null 2>&1; then
    for port in "${PORT}" "${PORTAL_PORT}"; do
      lsof -tiTCP:"${port}" -sTCP:LISTEN 2>/dev/null | xargs kill 2>/dev/null || true
    done
  fi
  if [ -n "${DEV_VARS_BACKUP}" ]; then
    mv "${DEV_VARS_BACKUP}" .dev.vars
  else
    rm -f .dev.vars
  fi
  if [ -n "${PORTAL_DEV_VARS_BACKUP}" ]; then
    mv "${PORTAL_DEV_VARS_BACKUP}" "${PORTAL_DIR}/.dev.vars"
  else
    rm -f "${PORTAL_DIR}/.dev.vars"
  fi
  rm -rf "${WORKDIR}"
}
trap cleanup EXIT

fail() {
  echo "SMOKE FAIL: $1" >&2
  echo "--- cat-gallery cf dev log (tail) ---" >&2
  tail -20 "${WORKDIR}/cf-dev.log" >&2 || true
  echo "--- gatekeeper cf dev log (tail) ---" >&2
  tail -20 "${WORKDIR}/portal.log" >&2 || true
  exit 1
}

wait_ready() {
  local url="$1" label="$2"
  for _ in $(seq 1 45); do
    if curl -s -o /dev/null "${url}"; then return 0; fi
    sleep 1
  done
  fail "${label} did not start"
}

echo "==> building gatekeeper dependency graph (auth-passkey dist for cf dev bundling)"
(cd ../.. && bunx turbo run build --filter=@ilovecode33/auth-gatekeeper... >/dev/null 2>&1) \
  || fail "turbo build @ilovecode33/auth-gatekeeper..."

echo "==> preparing local D1s + throwaway tokens"
if [ -f .dev.vars ]; then
  DEV_VARS_BACKUP="$(mktemp)"
  cp .dev.vars "${DEV_VARS_BACKUP}"
fi
if [ -f "${PORTAL_DIR}/.dev.vars" ]; then
  PORTAL_DEV_VARS_BACKUP="$(mktemp)"
  cp "${PORTAL_DIR}/.dev.vars" "${PORTAL_DEV_VARS_BACKUP}"
fi
cat > .dev.vars <<EOF
ADMIN_TOKEN=${TOKEN}
AUTH_GATEKEEPER_CLIENT_SECRET=${CLIENT_SECRET}
EOF
cat > "${PORTAL_DIR}/.dev.vars" <<EOF
AUTH_ADMIN_TOKEN=${PORTAL_TOKEN}
APP_SECRET_CAT_GALLERY=${CLIENT_SECRET}
AUTH_APPS_JSON=[{"id":"cat-gallery","origin":"${BASE}","secretEnv":"APP_SECRET_CAT_GALLERY"}]
EOF
bunx cf d1 migrations apply "${CAT_DB_ID}" --local --dir migrations >/dev/null 2>&1 \
  || fail "cat-gallery cf d1 migrations apply --local"
(cd "${PORTAL_DIR}" && bunx cf d1 migrations apply "${PORTAL_DB_ID}" --local --dir migrations >/dev/null 2>&1) \
  || fail "gatekeeper cf d1 migrations apply --local"

echo "==> starting gatekeeper portal on ${PORTAL_BASE} + cat-gallery on ${BASE} (cf dev)"
(cd "${PORTAL_DIR}" && bunx cf dev >"${WORKDIR}/portal.log" 2>&1) &
PORTAL_PID=$!
wait_ready "${PORTAL_BASE}/health" "gatekeeper portal"
bunx cf dev >"${WORKDIR}/cf-dev.log" 2>&1 &
SERVER_PID=$!
wait_ready "${BASE}/api/gallery.json" "cat-gallery worker"

manifest_field() {
  curl -s "${BASE}/api/gallery.json" | bun -e "const m=await new Response(Bun.stdin.stream()).json(); console.log($1);"
}
photo_id() {
  manifest_field "m.images[0]?.id ?? ''"
}
images_count() {
  manifest_field "m.images.length"
}

echo "==> auth: 401 without token, ok with token"
code="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/api/admin/me")"
[ "${code}" = "401" ] || fail "GET /api/admin/me without token returned ${code}, expected 401"
curl -s -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/me" | grep -q '"ok":true' \
  || fail "GET /api/admin/me with token did not return ok"

echo "==> gatekeeper portal: passkey options + recovery-token code exchange"
curl -s "${PORTAL_BASE}/login?app=cat-gallery&return_to=/admin" | grep -q 'id="root"' \
  || fail "portal login SPA not served at /login"
curl -s "${PORTAL_BASE}/api/passkey/login/options" | grep -q '"challenge"' \
  || fail "portal passkey login options missing challenge"
LOGIN_RESP="$(curl -s -X POST -H 'content-type: application/json' \
  -d "{\"token\":\"${PORTAL_TOKEN}\",\"app\":\"cat-gallery\",\"returnTo\":\"/admin\"}" \
  "${PORTAL_BASE}/api/auth/token")"
CODE="$(printf '%s' "${LOGIN_RESP}" | bun -e "const d=JSON.parse(await new Response(Bun.stdin.stream()).text()); console.log(new URL(d.redirect).searchParams.get('code') ?? '');")"
[ -n "${CODE}" ] || fail "portal token login did not issue a redirect code: ${LOGIN_RESP}"
# Accept: text/html matters: with the default assets handling, Cloudflare
# serves the SPA fallback for browser navigations without invoking the
# Worker (the callback would 200 and never set the cookie). runWorkerFirst
# in cloudflare.config.ts fixes prod; this assertion guards it in smoke.
code="$(curl -s -c "${WORKDIR}/jar" -H 'Accept: text/html' -o /dev/null -w '%{http_code}' "${BASE}/auth/callback?code=${CODE}&return_to=/admin")"
[ "${code}" = "302" ] || fail "cat callback returned ${code}, expected 302"
grep -q "cat_admin_session" "${WORKDIR}/jar" || fail "callback did not set the session cookie"
curl -s -b "${WORKDIR}/jar" "${BASE}/api/admin/photos" | grep -q '"photos"' \
  || fail "session cookie from portal code was not accepted"
code="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/auth/callback?code=${CODE}&return_to=/admin")"
[ "${code}" = "401" ] || fail "replayed login code returned ${code}, expected 401"

echo "==> gatekeeper portal: active logout revokes the portal session"
curl -s -c "${WORKDIR}/jarp" -X POST -H 'content-type: application/json' \
  -d "{\"token\":\"${PORTAL_TOKEN}\"}" "${PORTAL_BASE}/api/auth/token" >/dev/null
curl -s -b "${WORKDIR}/jarp" "${PORTAL_BASE}/api/me" | grep -q 'authenticated' \
  || fail "portal session was not established by token login"
curl -s -b "${WORKDIR}/jarp" -c "${WORKDIR}/jarp" -X POST "${PORTAL_BASE}/api/auth/logout" \
  | grep -q '"ok":true' || fail "POST /api/auth/logout did not answer ok"
code="$(curl -s -o /dev/null -w '%{http_code}' -b "${WORKDIR}/jarp" "${PORTAL_BASE}/api/me")"
[ "${code}" = "401" ] || fail "portal session still valid after logout (returned ${code})"

echo "==> token -> session exchange + logout"
curl -s -c "${WORKDIR}/jar2" -H "Authorization: Bearer ${TOKEN}" -X POST "${BASE}/api/admin/session" \
  | grep -q '"ok":true' || fail "POST /api/admin/session did not exchange the token"
grep -q "cat_admin_session" "${WORKDIR}/jar2" || fail "session exchange did not set a cookie"
curl -s -b "${WORKDIR}/jar2" -X DELETE "${BASE}/api/admin/session" >/dev/null
code="$(curl -s -b "${WORKDIR}/jar2" -o /dev/null -w '%{http_code}' "${BASE}/api/admin/photos")"
[ "${code}" = "401" ] || fail "session still valid after logout (returned ${code})"

echo "==> upload one photo via the bulk script (--api)"
mkdir -p "${WORKDIR}/photos"
bun -e "import sharp from 'sharp'; await sharp({create:{width:1600,height:1200,channels:3,background:{r:200,g:120,b:60}}}).jpeg().toFile('${WORKDIR}/photos/cat-one.jpg');" \
  || fail "could not generate test photo"
ADMIN_TOKEN="${TOKEN}" bun scripts/upload-to-r2.mjs "${WORKDIR}/photos" --api "${BASE}" \
  | grep -q "created" || fail "bulk upload via --api did not succeed"

ID="$(photo_id)"
[ -n "${ID}" ] || fail "manifest does not contain the uploaded photo"
KEY="$(manifest_field "m.images[0].variants.wall.key")"
code="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/${KEY}")"
[ "${code}" = "200" ] || fail "variant ${KEY} returned ${code}, expected 200"

echo "==> dedupe + wrong-token rejection"
ADMIN_TOKEN="${TOKEN}" bun scripts/upload-to-r2.mjs "${WORKDIR}/photos" --api "${BASE}" \
  | grep -q "deduped" || fail "re-upload of the same original was not deduped"
if ADMIN_TOKEN=wrong bun scripts/upload-to-r2.mjs "${WORKDIR}/photos" --api "${BASE}" >/dev/null 2>&1; then
  fail "upload with a wrong token unexpectedly succeeded"
fi

echo "==> attach original after create (web-admin background flow)"
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" \
  -F "original=@${WORKDIR}/photos/cat-one.jpg" "${BASE}/api/admin/photos/${ID}/original" \
  | grep -q '"ok":true' || fail "attach original did not succeed"
if curl -s -X POST -H "Authorization: Bearer wrong" \
  -F "original=@${WORKDIR}/photos/cat-one.jpg" "${BASE}/api/admin/photos/${ID}/original" \
  | grep -q '"ok":true'; then
  fail "attach original unexpectedly succeeded with a wrong token"
fi

echo "==> PATCH photo + PUT settings"
curl -s -X PATCH -H "Authorization: Bearer ${TOKEN}" -H 'content-type: application/json' \
  -d '{"title":"Smoke Cat","tags":["smoke"]}' "${BASE}/api/admin/photos/${ID}" \
  | grep -q "Smoke Cat" || fail "PATCH did not update the title"
curl -s -X PUT -H "Authorization: Bearer ${TOKEN}" -H 'content-type: application/json' \
  -d '{"title":"Smoke Gallery","subtitle":"ci","speed":2}' "${BASE}/api/admin/settings" \
  | grep -q "Smoke Gallery" || fail "PUT settings did not stick"
[ "$(manifest_field "m.title")" = "Smoke Gallery" ] || fail "manifest title does not reflect settings"
[ "$(manifest_field "m.speed")" = "2" ] || fail "manifest speed does not reflect settings"
ETAG="$(curl -s -D - -o /dev/null "${BASE}/api/gallery.json" | grep -i '^etag:' | tr -d '\r' | awk '{print $2}')"
[ -n "${ETAG}" ] || fail "manifest response has no etag"
code="$(curl -s -o /dev/null -w '%{http_code}' -H "If-None-Match: ${ETAG}" "${BASE}/api/gallery.json")"
[ "${code}" = "304" ] || fail "conditional manifest returned ${code}, expected 304"

echo "==> temporary API keys + MCP endpoint (mint, scoped upload, admission, revoke)"
KEY_RESP="$(curl -s -X POST -H "Authorization: Bearer ${TOKEN}" -H 'content-type: application/json' \
  -d '{"label":"smoke-mcp","scope":"manage","expiresInHours":24}' "${BASE}/api/admin/api-keys")"
printf '%s' "$KEY_RESP" | grep -q '"token":"cgk_' \
  || fail "POST /api/admin/api-keys did not mint a cgk_ key: ${KEY_RESP}"
key_field() {
  printf '%s' "$KEY_RESP" | bun -e "const d=JSON.parse(await new Response(Bun.stdin.stream()).text()); console.log($1);"
}
MCP_KEY="$(key_field "d.token")"
KEY_ID="$(key_field "d.id")"
code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${TOKEN}" \
  -H 'content-type: application/json' -d '{"scope":"admin"}' "${BASE}/api/admin/api-keys")"
[ "${code}" = "400" ] || fail "POST /api/admin/api-keys with scope=admin returned ${code}, expected 400"
curl -s -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/api-keys" | grep -q 'smoke-mcp' \
  || fail "GET /api/admin/api-keys does not list the minted key"
UPLOAD_RESP="$(curl -s -X POST -H "Authorization: Bearer ${TOKEN}" -H 'content-type: application/json' \
  -d '{"label":"smoke-upload","scope":"upload","expiresInHours":24}' "${BASE}/api/admin/api-keys")"
UPLOAD_KEY="$(printf '%s' "$UPLOAD_RESP" | bun -e "const d=JSON.parse(await new Response(Bun.stdin.stream()).text()); console.log(d.token);")"
code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' "${BASE}/mcp")"
[ "${code}" = "401" ] || fail "POST /mcp without auth returned ${code}, expected 401"
curl -s -H "Authorization: Bearer ${MCP_KEY}" -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"smoke","version":"1"}}}' "${BASE}/mcp" \
  | grep -q 'cat-gallery' || fail "MCP initialize did not answer"

echo "==> MCP upload_photo via the standalone compressor CLI"
bun -e "import sharp from 'sharp'; await sharp({create:{width:1600,height:1200,channels:3,background:{r:90,g:160,b:90}}}).jpeg().toFile('${WORKDIR}/mcp-cat.jpg');" \
  || fail "could not generate MCP test photo"
bun scripts/compress-upload.mjs "${WORKDIR}/mcp-cat.jpg" --tags smoke --out "${WORKDIR}/mcp-payload.json" \
  || fail "compress-upload.mjs failed on the MCP test photo"
MCP_ID="$(bun -e "const p=JSON.parse(await Bun.file('${WORKDIR}/mcp-payload.json').text()); console.log(p.sourceHash.slice(0, 16));")"
bun -e "const p=JSON.parse(await Bun.file('${WORKDIR}/mcp-payload.json').text()); await Bun.write('${WORKDIR}/mcp-call.json', JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'upload_photo',arguments:p}}));" \
  || fail "could not build the MCP upload call"
curl -s -H "Authorization: Bearer ${MCP_KEY}" -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  --data-binary @"${WORKDIR}/mcp-call.json" "${BASE}/mcp" | grep -q "${MCP_ID}" \
  || fail "MCP upload_photo did not return the created photo"
[ "$(images_count)" = "2" ] || fail "manifest does not contain the MCP-uploaded photo"

echo "==> MCP admission + scope denial, then revoke"
bun -e "await Bun.write('${WORKDIR}/mcp-oversize.json', JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'upload_photo',arguments:{sourceHash:'b'.repeat(64),data:'A'.repeat(3000000)}}}));" \
  || fail "could not build the oversize MCP call"
curl -s -H "Authorization: Bearer ${MCP_KEY}" -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  --data-binary @"${WORKDIR}/mcp-oversize.json" "${BASE}/mcp" | grep -q 'admission limit' \
  || fail "oversized MCP artifact was not rejected at admission"
[ "$(images_count)" = "2" ] || fail "oversized MCP artifact changed the manifest"
curl -s -H "Authorization: Bearer ${UPLOAD_KEY}" -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_photos","arguments":{}}}' "${BASE}/mcp" \
  | grep -q 'forbidden_scope' || fail "upload-scoped key was not denied list_photos"
code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${MCP_KEY}" "${BASE}/api/admin/photos/${MCP_ID}/purge")"
[ "${code}" = "403" ] || fail "manage-scoped key purge returned ${code}, expected 403"
curl -s -X DELETE -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/api-keys/${KEY_ID}" | grep -q '"ok":true' \
  || fail "DELETE /api/admin/api-keys/:id did not revoke"
code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${MCP_KEY}" \
  -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' "${BASE}/mcp")"
[ "${code}" = "401" ] || fail "revoked key still worked on /mcp (returned ${code})"

echo "==> OAuth (gatekeeper AS): discovery, DCR, consent authorize, token exchange, refresh, grant revoke"
curl -s "${BASE}/.well-known/oauth-protected-resource/mcp" | grep -q 'authorization_servers' \
  || fail "protected-resource metadata missing on the MCP resource"
curl -s "${BASE}/.well-known/oauth-protected-resource/mcp" | grep -q "${PORTAL_BASE}" \
  || fail "protected-resource metadata does not point at the gatekeeper issuer"
curl -s "${PORTAL_BASE}/.well-known/oauth-authorization-server" | grep -q 'token_endpoint' \
  || fail "OAuth authorization-server metadata missing on the gatekeeper"
curl -s -D "${WORKDIR}/mcp-401-headers.txt" -o /dev/null -X POST -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' "${BASE}/mcp"
grep -qi 'resource_metadata=' "${WORKDIR}/mcp-401-headers.txt" \
  || fail "/mcp 401 does not carry the resource_metadata discovery pointer"
curl -s -c "${WORKDIR}/jar4" -X POST -H 'content-type: application/json' \
  -d "{\"token\":\"${PORTAL_TOKEN}\"}" "${PORTAL_BASE}/api/auth/token" >/dev/null
CLIENT_RESP="$(curl -s -X POST -H 'content-type: application/json' \
  -d '{"client_name":"Smoke OAuth Client","redirect_uris":["http://127.0.0.1:8911/callback"],"grant_types":["authorization_code","refresh_token"],"response_types":["code"],"token_endpoint_auth_method":"none"}' \
  "${PORTAL_BASE}/oauth/register")"
OAUTH_CLIENT_ID="$(printf '%s' "$CLIENT_RESP" | bun -e "const d=JSON.parse(await new Response(Bun.stdin.stream()).text()); console.log(d.client_id ?? '');")"
[ -n "${OAUTH_CLIENT_ID}" ] || fail "OAuth dynamic registration did not issue a client_id: ${CLIENT_RESP}"
VERIFIER="smoke-verifier-smoke-verifier-smoke-verifier-0123456789"
CHALLENGE="$(bun -e "const d=await crypto.subtle.digest('SHA-256', new TextEncoder().encode('${VERIFIER}')); console.log(Buffer.from(d).toString('base64url'));")"
AUTH_URL="${PORTAL_BASE}/authorize?response_type=code&client_id=${OAUTH_CLIENT_ID}&redirect_uri=http%3A%2F%2F127.0.0.1%3A8911%2Fcallback&scope=manage%20offline_access&state=smoke&code_challenge=${CHALLENGE}&code_challenge_method=S256&resource=http%3A%2F%2Flocalhost%3A3203%2Fmcp"
curl -s -b "${WORKDIR}/jar4" -c "${WORKDIR}/jar4" "${AUTH_URL}" -o "${WORKDIR}/consent.html"
grep -q 'Smoke OAuth Client' "${WORKDIR}/consent.html" \
  || fail "OAuth consent page did not render for the registered client"
HANDLE="$(grep -o 'name="handle" value="[^"]*"' "${WORKDIR}/consent.html" | sed 's/.*value="//; s/"$//')"
[ -n "${HANDLE}" ] || fail "consent page did not carry a handle"
# The consent cookie is __Host- + Secure: curl will not reliably send it
# back over http://localhost from the jar, so forward both cookies by hand.
COOKIE_HEADER="$(grep -E 'auth_portal_session|__Host-oauth-consent-' "${WORKDIR}/jar4" | awk '{printf "%s%s=%s", (NR>1 ? "; " : ""), $6, $7}')"
curl -s -H "Cookie: ${COOKIE_HEADER}" -o /dev/null -D "${WORKDIR}/oauth-headers.txt" \
  --data-urlencode "handle=${HANDLE}" --data-urlencode "decision=approve" \
  --data-urlencode "scope=manage" --data-urlencode "scope=offline_access" \
  "${PORTAL_BASE}/authorize"
CODE="$(bun -e "const t=await Bun.file('${WORKDIR}/oauth-headers.txt').text(); const line=t.split('\n').find((l) => l.toLowerCase().startsWith('location:')) ?? ''; console.log(new URL(line.slice(9).trim()).searchParams.get('code') ?? '');")"
[ -n "${CODE}" ] || fail "OAuth approve did not redirect with a code"
token_field() {
  printf '%s' "$1" | bun -e "const d=JSON.parse(await new Response(Bun.stdin.stream()).text()); console.log($2);"
}
TOKEN_RESP="$(curl -s -X POST --data-urlencode "grant_type=authorization_code" \
  --data-urlencode "code=${CODE}" --data-urlencode "client_id=${OAUTH_CLIENT_ID}" \
  --data-urlencode "redirect_uri=http://127.0.0.1:8911/callback" \
  --data-urlencode "code_verifier=${VERIFIER}" "${PORTAL_BASE}/oauth/token")"
OAUTH_ACCESS="$(token_field "$TOKEN_RESP" "d.access_token ?? ''")"
OAUTH_REFRESH="$(token_field "$TOKEN_RESP" "d.refresh_token ?? ''")"
printf '%s' "$TOKEN_RESP" | grep -q '"scope"' \
  || fail "OAuth token exchange did not issue tokens: ${TOKEN_RESP}"
curl -s -H "Authorization: Bearer ${OAUTH_ACCESS}" -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_auth_info","arguments":{}}}' "${BASE}/mcp" \
  | grep -q 'oauth' || fail "OAuth access token did not authenticate /mcp"
REFRESH_RESP="$(curl -s -X POST --data-urlencode "grant_type=refresh_token" \
  --data-urlencode "refresh_token=${OAUTH_REFRESH}" --data-urlencode "client_id=${OAUTH_CLIENT_ID}" \
  "${PORTAL_BASE}/oauth/token")"
OAUTH_ACCESS2="$(token_field "$REFRESH_RESP" "d.access_token ?? ''")"
[ -n "${OAUTH_ACCESS2}" ] && [ "${OAUTH_ACCESS2}" != "${OAUTH_ACCESS}" ] \
  || fail "OAuth refresh rotation did not issue a fresh access token: ${REFRESH_RESP}"
curl -s -b "${WORKDIR}/jar4" "${PORTAL_BASE}/api/oauth/grants" \
  | grep -q 'Smoke OAuth Client' || fail "OAuth grant not listed for management in the portal"
GRANT_ID="$(curl -s -b "${WORKDIR}/jar4" "${PORTAL_BASE}/api/oauth/grants" \
  | bun -e "const d=JSON.parse(await new Response(Bun.stdin.stream()).text()); console.log(d.grants.find((g) => g.clientName === 'Smoke OAuth Client')?.id ?? '');")"
[ -n "${GRANT_ID}" ] || fail "could not resolve the OAuth grant id for revocation"
curl -s -b "${WORKDIR}/jar4" -X DELETE "${PORTAL_BASE}/api/oauth/grants/${GRANT_ID}" \
  | grep -q '"ok":true' || fail "DELETE /api/oauth/grants/:id did not revoke"
code="$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer ${OAUTH_ACCESS2}" \
  -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' "${BASE}/mcp")"
[ "${code}" = "401" ] || fail "revoked OAuth grant token still worked on /mcp (returned ${code})"

echo "==> trash / restore / purge lifecycle"
code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/purge")"
[ "${code}" = "409" ] || fail "purge before trash returned ${code}, expected 409"
# Two photos are live at this point (bulk-script + MCP uploads); the
# lifecycle below operates on the bulk-script photo (${ID}).
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/trash" >/dev/null
[ "$(images_count)" = "1" ] || fail "manifest still lists the trashed photo"
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/restore" >/dev/null
[ "$(images_count)" = "2" ] || fail "manifest does not list the restored photo"
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/trash" >/dev/null
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/purge" >/dev/null
[ "$(images_count)" = "1" ] || fail "manifest still lists the purged photo"
code="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/${KEY}")"
[ "${code}" = "404" ] || fail "purged variant returned ${code}, expected 404"

echo "SMOKE OK: cat-gallery + gatekeeper closed loop verified on ${BASE} / ${PORTAL_BASE}"
