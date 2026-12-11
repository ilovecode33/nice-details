-- Auth gatekeeper portal catalog.
-- passkey_credentials / auth_challenges: schema owned by @ilovecode33/auth-passkey
-- (see packages/auth-passkey README). login_codes: one-time cross-app handoff
-- codes; portal_sessions: short-lived enrollment/management sessions on this
-- origin only (login-to-app itself is stateless via login codes).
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

CREATE TABLE IF NOT EXISTS login_codes (
  code_hash TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  user_handle TEXT NOT NULL,
  return_to TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE IF NOT EXISTS portal_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);
