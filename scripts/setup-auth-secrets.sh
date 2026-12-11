#!/usr/bin/env bash
# Generate the auth gatekeeper / cat-gallery secrets and upload them to
# GitHub repository secrets via `gh`, without any value ever being printed.
#
#   AUTH_PORTAL_ADMIN_TOKEN                portal recovery/enrollment token (human-typed)
#   AUTH_PORTAL_CLIENT_SECRET_CAT_GALLERY  portal<->cat-gallerly exchange secret (machine-only)
#   CAT_GALLERY_ADMIN_TOKEN                cat-gallery script/recovery token (human-typed)
#
# Each value is generated once (openssl rand -hex 32): piped straight into
# `gh secret set`, and also recorded in a local chmod-600 env file so the
# human-typed tokens can be retrieved for passkey enrollment — move them to
# a password manager afterwards and delete the local file. The client
# secret is recorded there too, only for local-dev parity.
#
# Existing secrets are skipped unless CONFIRM_OVERWRITE=1 (rotation).
# Requires: gh (authenticated), openssl. Run from anywhere in the repo.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
umask 077

OUT_FILE="${AUTH_SECRETS_FILE:-$HOME/.config/ilovecode33/auth-secrets.env}"
mkdir -p "$(dirname "${OUT_FILE}")"

command -v gh >/dev/null || { echo "error: gh not found on PATH" >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "error: gh is not authenticated" >&2; exit 1; }

if [ ! -f "${OUT_FILE}" ]; then
  {
    printf '# ilovecode33 auth secrets — generated %s\n' "$(date -Iseconds 2>/dev/null || date)"
    printf '# Human-typed tokens: move to your password manager, then delete this file.\n'
  } >"${OUT_FILE}"
fi

for NAME in AUTH_PORTAL_ADMIN_TOKEN AUTH_PORTAL_CLIENT_SECRET_CAT_GALLERY CAT_GALLERY_ADMIN_TOKEN; do
  if gh secret list 2>/dev/null | cut -f1 | grep -qx "${NAME}" && [ "${CONFIRM_OVERWRITE:-}" != "1" ]; then
    echo "skip ${NAME} (already set; CONFIRM_OVERWRITE=1 to rotate)"
    continue
  fi
  VALUE="$(openssl rand -hex 32)"
  printf '%s' "${VALUE}" | gh secret set "${NAME}" >/dev/null
  grep -v "^${NAME}=" "${OUT_FILE}" >"${OUT_FILE}.tmp" || true
  mv "${OUT_FILE}.tmp" "${OUT_FILE}"
  printf '%s=%s\n' "${NAME}" "${VALUE}" >>"${OUT_FILE}"
  unset VALUE
  echo "set ${NAME} (value not printed; stored locally in ${OUT_FILE})"
done

chmod 600 "${OUT_FILE}"
echo "done. Verify with: gh secret list"
