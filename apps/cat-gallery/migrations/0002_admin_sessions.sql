-- Browser admin sessions for cat-gallery (HttpOnly cookies issued after a
-- Bearer-token exchange or an auth-gatekeeper portal login-code exchange).
-- Only SHA-256 hashes of session tokens are stored. Passkey credentials live
-- in the gatekeeper portal's own database; this app never sees them.
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);
