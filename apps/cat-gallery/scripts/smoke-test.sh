#!/usr/bin/env bash
# Local/CI smoke test for the cat-gallery Worker closed loop.
#
# Starts `wrangler dev --local` against a throwaway .dev.vars token and a
# local D1, then exercises the real flows end to end: 401 without a token,
# bulk-script upload via --api, D1-generated manifest, /v1/* variant
# serving, dedupe, wrong-token rejection, PATCH + settings, and the
# trash → restore → purge lifecycle. Requires a built dist/
# (for wrangler's assets binding) and bun on PATH. Exits non-zero on the
# first failed assertion. A pre-existing .dev.vars is restored afterwards.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
PORT="${SMOKE_PORT:-8787}"
BASE="http://localhost:${PORT}"
TOKEN="smoke-token"
WORKDIR="$(mktemp -d)"
DEV_VARS_BACKUP=""
SERVER_PID=""

cleanup() {
  if [ -n "${SERVER_PID}" ]; then
    kill "${SERVER_PID}" 2>/dev/null || true
  fi
  # bunx spawns wrangler as a child; make sure the port is actually free.
  pkill -f "wrangler dev --local --port ${PORT}" 2>/dev/null || true
  if [ -n "${DEV_VARS_BACKUP}" ]; then
    mv "${DEV_VARS_BACKUP}" .dev.vars
  else
    rm -f .dev.vars
  fi
  rm -rf "${WORKDIR}"
}
trap cleanup EXIT

fail() {
  echo "SMOKE FAIL: $1" >&2
  echo "--- wrangler dev log (tail) ---" >&2
  tail -20 "${WORKDIR}/wrangler.log" >&2 || true
  exit 1
}

echo "==> preparing local D1 + throwaway token"
if [ -f .dev.vars ]; then
  DEV_VARS_BACKUP="$(mktemp)"
  cp .dev.vars "${DEV_VARS_BACKUP}"
fi
printf 'ADMIN_TOKEN=%s\n' "${TOKEN}" >.dev.vars
bunx wrangler d1 migrations apply cat-gallery --local >/dev/null 2>&1 \
  || fail "d1 migrations apply --local"

echo "==> starting wrangler dev on ${BASE}"
bunx wrangler dev --local --port "${PORT}" >"${WORKDIR}/wrangler.log" 2>&1 &
SERVER_PID=$!
for _ in $(seq 1 30); do
  if curl -s -o /dev/null "${BASE}/api/gallery.json"; then break; fi
  sleep 1
done
curl -s -o /dev/null "${BASE}/api/gallery.json" || fail "worker did not start"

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

echo "==> upload one photo via the bulk script (--api)"
mkdir -p "${WORKDIR}/photos"
bun -e "import sharp from 'sharp'; await sharp({create:{width:1600,height:1200,channels:3,background:{r:200,g:120,b:60}}}).jpeg().toFile('${WORKDIR}/photos/cat-one.jpg');" \
  || fail "could not generate test photo"
ADMIN_TOKEN="${TOKEN}" bun scripts/upload-to-r2.mjs "${WORKDIR}/photos" --api "${BASE}" \
  | grep -q "created" || fail "bulk upload via --api did not create the photo"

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

echo "==> PATCH photo + PUT settings"
curl -s -X PATCH -H "Authorization: Bearer ${TOKEN}" -H 'content-type: application/json' \
  -d '{"title":"Smoke Cat","tags":["smoke"]}' "${BASE}/api/admin/photos/${ID}" \
  | grep -q "Smoke Cat" || fail "PATCH did not update the title"
curl -s -X PUT -H "Authorization: Bearer ${TOKEN}" -H 'content-type: application/json' \
  -d '{"title":"Smoke Gallery","subtitle":"ci"}' "${BASE}/api/admin/settings" \
  | grep -q "Smoke Gallery" || fail "PUT settings did not stick"
[ "$(manifest_field "m.title")" = "Smoke Gallery" ] || fail "manifest title does not reflect settings"

echo "==> trash / restore / purge lifecycle"
code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/purge")"
[ "${code}" = "409" ] || fail "purge before trash returned ${code}, expected 409"
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/trash" >/dev/null
[ "$(images_count)" = "0" ] || fail "manifest still lists the trashed photo"
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/restore" >/dev/null
[ "$(images_count)" = "1" ] || fail "manifest does not list the restored photo"
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/trash" >/dev/null
curl -s -X POST -H "Authorization: Bearer ${TOKEN}" "${BASE}/api/admin/photos/${ID}/purge" >/dev/null
[ "$(images_count)" = "0" ] || fail "manifest still lists the purged photo"
code="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/${KEY}")"
[ "${code}" = "404" ] || fail "purged variant returned ${code}, expected 404"

echo "SMOKE OK: cat-gallery Worker closed loop verified on ${BASE}"
