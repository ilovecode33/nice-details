//! Versioned SQLite migrations.
//!
//! The base schema (v1) is immutable — never add columns to it. Every later
//! change is an ordered migration in `MIGRATIONS`, applied once and recorded
//! in `schema_migrations`. This keeps the database schema reproducible and
//! makes upgrades safe across container restarts.

use sqlx::SqlitePool;

/// A single migration: unique version number + the SQL to apply.
struct Migration {
    version: i64,
    name: &'static str,
    sql: &'static str,
}

/// Immutable initial schema. Do not modify — create a new migration instead.
const BASE_SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS images (
    id TEXT PRIMARY KEY, src TEXT NOT NULL, title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_images_src ON images (src);
CREATE TABLE IF NOT EXISTS jobs (
    id          TEXT PRIMARY KEY,
    status      TEXT NOT NULL DEFAULT 'pending',
    attempts    INTEGER NOT NULL DEFAULT 0,
    raw_path    TEXT NOT NULL,
    filename    TEXT NOT NULL,
    title       TEXT NOT NULL DEFAULT '',
    tags        TEXT NOT NULL DEFAULT '',
    result_src  TEXT,
    error       TEXT,
    notified    INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs (status, created_at);
"#;

/// Ordered, append-only migrations. Never edit an applied migration — add a
/// new one with a higher version number.
const MIGRATIONS: &[Migration] = &[
    Migration {
        version: 1,
        name: "add_image_dimensions",
        sql: r#"
            ALTER TABLE images ADD COLUMN width INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE images ADD COLUMN height INTEGER NOT NULL DEFAULT 0;
        "#,
    },
    Migration {
        version: 2,
        name: "add_console_thumb_src",
        sql: "ALTER TABLE images ADD COLUMN thumb_src TEXT NOT NULL DEFAULT '';",
    },
    Migration {
        version: 3,
        name: "add_job_progress_columns",
        sql: r#"
            ALTER TABLE jobs ADD COLUMN progress INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE jobs ADD COLUMN stage TEXT NOT NULL DEFAULT '';
            ALTER TABLE jobs ADD COLUMN duration_ms INTEGER NOT NULL DEFAULT 0;
        "#,
    },
    Migration {
        version: 4,
        name: "add_source_hash_for_upload_dedup",
        sql: r#"
            ALTER TABLE images ADD COLUMN source_hash TEXT NOT NULL DEFAULT '';
            ALTER TABLE jobs ADD COLUMN source_hash TEXT NOT NULL DEFAULT '';
            CREATE INDEX IF NOT EXISTS idx_images_source_hash ON images (source_hash);
            CREATE INDEX IF NOT EXISTS idx_jobs_source_hash ON jobs (source_hash, status);
        "#,
    },
    // Add future migrations here, e.g.:
    // Migration { version: 3, name: "foo", sql: "ALTER TABLE ...;" },
];

/// Apply base schema, then any migrations not yet recorded. Returns the
/// number of migrations applied.
pub async fn migrate(pool: &SqlitePool) -> Result<usize, sqlx::Error> {
    sqlx::query("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)")
        .execute(pool).await?;

    // Base schema is applied verbatim; IF NOT EXISTS makes it safe for both
    // fresh and already-initialized databases.
    for stmt in BASE_SCHEMA.split(';').map(str::trim).filter(|s| !s.is_empty()) {
        sqlx::query(stmt).execute(pool).await?;
    }

    let mut applied = 0;
    for m in MIGRATIONS {
        let exists: Option<i64> = sqlx::query_scalar("SELECT version FROM schema_migrations WHERE version = ?")
            .bind(m.version).fetch_optional(pool).await?;
        if exists.is_some() { continue; }

        // Execute each statement, tolerating statements whose effect already
        // exists (e.g. a legacy DB that was created before the migration
        // system and already has the column). SQLite ALTER TABLE ADD COLUMN
        // errors with "duplicate column name"; CREATE TABLE IF NOT EXISTS is
        // already idempotent. We treat duplicate-column errors as success.
        for stmt in m.sql.split(';').map(str::trim).filter(|s| !s.is_empty()) {
            if let Err(e) = sqlx::query(stmt).execute(pool).await {
                if !is_already_exists(&e) {
                    return Err(e);
                }
            }
        }
        sqlx::query("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)")
            .bind(m.version).bind(m.name).bind(chrono::Utc::now().to_rfc3339())
            .execute(pool).await?;
        applied += 1;
    }
    Ok(applied)
}

/// True when a SQLite error means the target already exists (idempotent).
fn is_already_exists(e: &sqlx::Error) -> bool {
    let msg = e.to_string().to_lowercase();
    msg.contains("duplicate column") || msg.contains("already exists")
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
    use std::str::FromStr;

    async fn mem_pool() -> SqlitePool {
        let opts = SqliteConnectOptions::from_str("sqlite::memory:").unwrap().create_if_missing(true);
        SqlitePoolOptions::new().max_connections(1).connect_with(opts).await.unwrap()
    }

    #[tokio::test]
    async fn migrations_apply_once_and_record_versions() {
        let pool = mem_pool().await;
        // First run applies all migrations.
        let applied = migrate(&pool).await.unwrap();
        assert_eq!(applied, MIGRATIONS.len());
        let versions: Vec<i64> = sqlx::query_scalar("SELECT version FROM schema_migrations ORDER BY version")
            .fetch_all(&pool).await.unwrap();
        assert_eq!(versions, vec![1, 2, 3, 4]);
        // Second run is a no-op.
        let applied2 = migrate(&pool).await.unwrap();
        assert_eq!(applied2, 0);
        // Columns from migrations exist.
        let _: i64 = sqlx::query_scalar("SELECT width FROM images LIMIT 1")
            .fetch_optional(&pool).await.unwrap().unwrap_or(0);
    }

    #[tokio::test]
    async fn migrations_tolerate_preexisting_columns() {
        // Simulate a legacy DB: base schema + columns added out-of-band, but
        // no schema_migrations table. Migration must not error on duplicates.
        let pool = mem_pool().await;
        for stmt in BASE_SCHEMA.split(';').map(str::trim).filter(|s| !s.is_empty()) {
            sqlx::query(stmt).execute(&pool).await.unwrap();
        }
        sqlx::query("ALTER TABLE images ADD COLUMN width INTEGER NOT NULL DEFAULT 0").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE images ADD COLUMN height INTEGER NOT NULL DEFAULT 0").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE images ADD COLUMN thumb_src TEXT NOT NULL DEFAULT ''").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE jobs ADD COLUMN progress INTEGER NOT NULL DEFAULT 0").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE jobs ADD COLUMN stage TEXT NOT NULL DEFAULT ''").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE jobs ADD COLUMN duration_ms INTEGER NOT NULL DEFAULT 0").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE images ADD COLUMN source_hash TEXT NOT NULL DEFAULT ''").execute(&pool).await.unwrap();
        sqlx::query("ALTER TABLE jobs ADD COLUMN source_hash TEXT NOT NULL DEFAULT ''").execute(&pool).await.unwrap();

        let applied = migrate(&pool).await.unwrap();
        assert_eq!(applied, MIGRATIONS.len(), "legacy columns tolerated, all migrations recorded");
    }
}
