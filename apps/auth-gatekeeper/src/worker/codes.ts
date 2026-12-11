import { randomToken, sha256Hex } from "@ilovecode33/auth-passkey";

/** One-time login handoff codes between the portal and a client app. */
const CODE_TTL_MS = 2 * 60 * 1000;

interface CodeRow {
  app_id: string;
  user_handle: string;
  return_to: string;
}

/** Issue a fresh code for `appId`; only its SHA-256 hash is stored. */
export async function issueLoginCode(
  db: D1Database,
  appId: string,
  userHandle: string,
  returnTo: string,
): Promise<string> {
  const code = randomToken(32);
  await db
    .prepare(
      "INSERT INTO login_codes (code_hash, app_id, user_handle, return_to, expires_at, used_at) VALUES (?, ?, ?, ?, ?, NULL)",
    )
    .bind(
      await sha256Hex(code),
      appId,
      userHandle,
      returnTo,
      new Date(Date.now() + CODE_TTL_MS).toISOString(),
    )
    .run();
  return code;
}

/**
 * Spend a code atomically: one UPDATE ... RETURNING guarded by unused +
 * unexpired, so concurrent exchanges cannot both succeed. The caller must
 * still check the row's app matches the exchanging app.
 */
export async function consumeLoginCode(
  db: D1Database,
  code: string,
): Promise<{ appId: string; userHandle: string; returnTo: string } | null> {
  const row = await db
    .prepare(
      `UPDATE login_codes SET used_at = ?
       WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?
       RETURNING app_id, user_handle, return_to`,
    )
    .bind(new Date().toISOString(), await sha256Hex(code), new Date().toISOString())
    .first<CodeRow>();
  if (!row) return null;
  return { appId: row.app_id, userHandle: row.user_handle, returnTo: row.return_to };
}
