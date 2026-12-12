-- Temporary API keys for the admin API (MCP server / scripts). Only the
-- SHA-256 hash of each key is stored; the raw key is shown once at mint
-- time in /admin. Scope is least-privilege: 'upload' may only create
-- photos and attach originals, 'manage' additionally lists/patches/
-- trashes/restores photos and edits settings. No scope may mint/revoke
-- keys or purge photos — those stay session/ADMIN_TOKEN-only.
CREATE TABLE IF NOT EXISTS admin_api_keys (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL DEFAULT '',
  scope TEXT NOT NULL DEFAULT 'upload' CHECK (scope IN ('upload', 'manage')),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_used_at TEXT,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_api_keys_expires_at ON admin_api_keys (expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_revoked_at ON admin_api_keys (revoked_at);
