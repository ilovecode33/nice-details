-- Cat gallery catalog: the single source of truth behind /api/gallery.json.
-- One row per photo (variants/tags as JSON) plus gallery settings; UNIQUE
-- source_hash deduplicates re-uploads of the same original. See README "Why D1"
-- for the free-tier headroom this schema runs within.
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  source_hash TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  taken_at TEXT,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  variants TEXT NOT NULL DEFAULT '{}',
  original_key TEXT,
  created_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_photos_deleted_at ON photos (deleted_at);
CREATE INDEX IF NOT EXISTS idx_photos_taken_at ON photos (taken_at);

CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);
