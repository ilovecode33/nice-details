import type { AuthChallengeRecord, PasskeyCredentialRecord, PasskeyStore } from "./types";

/** SQL the consuming app's migration must create (see package README). */
export const PASSKEY_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS passkey_credentials (
  id TEXT PRIMARY KEY,
  user_handle TEXT NOT NULL,
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0,
  transports TEXT NOT NULL DEFAULT '[]',
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_used_at TEXT
);
CREATE TABLE IF NOT EXISTS auth_challenges (
  challenge TEXT PRIMARY KEY,
  purpose TEXT NOT NULL,
  user_handle TEXT,
  expires_at TEXT NOT NULL
);
`;

interface CredentialRow {
  id: string;
  user_handle: string;
  public_key: string;
  counter: number;
  transports: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
}

interface ChallengeRow {
  challenge: string;
  purpose: string;
  user_handle: string | null;
  expires_at: string;
}

function parseTransports(text: string): string[] {
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

function rowToCredential(row: CredentialRow): PasskeyCredentialRecord {
  return {
    id: row.id,
    userHandle: row.user_handle,
    publicKey: row.public_key,
    counter: row.counter,
    transports: parseTransports(row.transports),
    label: row.label,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
  };
}

/**
 * D1-backed passkey store. Challenge consumption uses a single
 * `DELETE … RETURNING` statement so two concurrent verify calls cannot
 * both spend the same challenge.
 */
export function createD1PasskeyStore(db: D1Database): PasskeyStore {
  return {
    async saveCredential(credential) {
      await db
        .prepare(
          `INSERT INTO passkey_credentials
             (id, user_handle, public_key, counter, transports, label, created_at, last_used_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             public_key = excluded.public_key,
             counter = excluded.counter,
             transports = excluded.transports`,
        )
        .bind(
          credential.id,
          credential.userHandle,
          credential.publicKey,
          credential.counter,
          JSON.stringify(credential.transports),
          credential.label,
          credential.createdAt,
          credential.lastUsedAt,
        )
        .run();
    },

    async findCredential(id) {
      const row = await db
        .prepare(
          "SELECT id, user_handle, public_key, counter, transports, label, created_at, last_used_at FROM passkey_credentials WHERE id = ?",
        )
        .bind(id)
        .first<CredentialRow>();
      return row ? rowToCredential(row) : null;
    },

    async listCredentials(userHandle) {
      const { results } = await db
        .prepare(
          "SELECT id, user_handle, public_key, counter, transports, label, created_at, last_used_at FROM passkey_credentials WHERE user_handle = ? ORDER BY created_at, id",
        )
        .bind(userHandle)
        .all<CredentialRow>();
      return results.map(rowToCredential);
    },

    async deleteCredential(id, userHandle) {
      await db
        .prepare("DELETE FROM passkey_credentials WHERE id = ? AND user_handle = ?")
        .bind(id, userHandle)
        .run();
    },

    async touchCredential(id, counter, lastUsedAt) {
      await db
        .prepare("UPDATE passkey_credentials SET counter = ?, last_used_at = ? WHERE id = ?")
        .bind(counter, lastUsedAt, id)
        .run();
    },

    async saveChallenge(challenge) {
      await db
        .prepare(
          "INSERT INTO auth_challenges (challenge, purpose, user_handle, expires_at) VALUES (?, ?, ?, ?)",
        )
        .bind(challenge.challenge, challenge.purpose, challenge.userHandle, challenge.expiresAt)
        .run();
    },

    async takeChallenge(challenge) {
      const row = await db
        .prepare(
          "DELETE FROM auth_challenges WHERE challenge = ? RETURNING challenge, purpose, user_handle, expires_at",
        )
        .bind(challenge)
        .first<ChallengeRow>();
      if (!row) return null;
      return {
        challenge: row.challenge,
        purpose: row.purpose as AuthChallengeRecord["purpose"],
        userHandle: row.user_handle,
        expiresAt: row.expires_at,
      };
    },
  };
}
