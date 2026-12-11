//! SQLite-backed durable job queue.
//!
//! The API enqueues a `pending` job after saving the raw upload; the worker
//! atomically claims it with `BEGIN IMMEDIATE`, processes it, then marks it
//! `done` / `failed`. Jobs survive restarts and can be retried.

use sqlx::SqlitePool;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum JobStatus {
    Pending,
    Processing,
    Done,
    Failed,
}



#[derive(Debug, Clone)]
pub struct Job {
    pub id: String,
    pub status: String,
    pub attempts: i32,
    pub raw_path: String,
    pub filename: String,
    pub title: String,
    pub tags: String,
    pub result_src: Option<String>,
    pub error: Option<String>,
    pub progress: i32,
    pub stage: String,
    pub duration_ms: i64,
    pub source_hash: String,
}

/// Initialize the jobs table via the versioned migration system.
/// Kept as a thin wrapper for tests that create an in-memory pool.
pub async fn init_jobs(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    crate::migrations::migrate(pool).await?;
    Ok(())
}

pub async fn enqueue(
    pool: &SqlitePool,
    id: &str,
    raw_path: &str,
    filename: &str,
    title: &str,
    tags: &str,
    source_hash: &str,
) -> Result<(), sqlx::Error> {
    let now = chrono::Utc::now().to_rfc3339();
    sqlx::query(
        r#"INSERT INTO jobs (id, status, raw_path, filename, title, tags, source_hash, created_at, updated_at)
           VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?)"#,
    )
    .bind(id)
    .bind(raw_path)
    .bind(filename)
    .bind(title)
    .bind(tags)
    .bind(source_hash)
    .bind(&now)
    .bind(&now)
    .execute(pool)
    .await?;
    Ok(())
}

/// Find an active (pending/processing) job for the same original bytes, so a
/// duplicate upload while transcoding is in flight reuses the existing job
/// instead of enqueuing another one.
pub async fn find_active_by_source_hash(pool: &SqlitePool, hash: &str) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT id FROM jobs WHERE source_hash = ? AND status IN ('pending', 'processing') ORDER BY created_at DESC LIMIT 1",
    )
    .bind(hash)
    .fetch_optional(pool)
    .await
}

/// Reset orphaned `processing` jobs back to `pending` on worker startup.
/// This happens when a worker is killed/restarted mid-transcode; without it
/// those jobs would be stuck forever because `claim` only picks `pending`.
pub async fn recover_orphans(pool: &SqlitePool) -> Result<u64, sqlx::Error> {
    let now = chrono::Utc::now().to_rfc3339();
    let r = sqlx::query(
        "UPDATE jobs SET status = 'pending', progress = 0, stage = '', updated_at = ? WHERE status = 'processing'",
    )
    .bind(now)
    .execute(pool)
    .await?;
    Ok(r.rows_affected())
}

/// Atomically claim one pending job.
/// A single `UPDATE ... RETURNING` is atomic in SQLite (the write lock is held
/// for the whole statement), so two workers can never grab the same job.
pub async fn claim(pool: &SqlitePool) -> Result<Option<Job>, sqlx::Error> {
    let now = chrono::Utc::now().to_rfc3339();
    let row: Option<(String, String, i32, String, String, String, String, Option<String>, Option<String>, i32, String, i64, String)> =
        sqlx::query_as(
            r#"UPDATE jobs
               SET status = 'processing', updated_at = ?
               WHERE id = (
                   SELECT id FROM jobs WHERE status = 'pending'
                   ORDER BY created_at ASC LIMIT 1
               )
               RETURNING id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash"#,
        )
        .bind(&now)
        .fetch_optional(pool)
        .await?;

    Ok(row.map(|(id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash)| Job {
        id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash,
    }))
}

pub async fn mark_done(pool: &SqlitePool, id: &str, src: &str, duration_ms: i64) -> Result<(), sqlx::Error> {
    let now = chrono::Utc::now().to_rfc3339();
    sqlx::query("UPDATE jobs SET status = 'done', result_src = ?, error = NULL, duration_ms = ?, updated_at = ? WHERE id = ?")
        .bind(src)
        .bind(duration_ms)
        .bind(&now)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn mark_failed(pool: &SqlitePool, id: &str, err: &str) -> Result<(), sqlx::Error> {
    let now = chrono::Utc::now().to_rfc3339();
    // Retry up to 3 times, then mark failed permanently.
    sqlx::query(
        r#"UPDATE jobs
           SET attempts = attempts + 1,
               status = CASE WHEN attempts + 1 < 3 THEN 'pending' ELSE 'failed' END,
               error = ?, updated_at = ?
           WHERE id = ?"#,
    )
    .bind(err)
    .bind(&now)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

/// Mark a job failed without retrying. Used for permanent, deterministic
/// rejections (e.g. an image that is too large) so a bad file is not decoded
/// three times before giving up.
pub async fn mark_failed_permanent(pool: &SqlitePool, id: &str, err: &str) -> Result<(), sqlx::Error> {
    let now = chrono::Utc::now().to_rfc3339();
    sqlx::query("UPDATE jobs SET status = 'failed', error = ?, progress = 0, stage = '', updated_at = ? WHERE id = ?")
        .bind(err)
        .bind(&now)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

/// Fetch finished jobs that the API has not broadcast yet, and mark them
/// notified atomically with `UPDATE ... RETURNING` so each event is delivered
/// exactly once (even with multiple API instances).
pub async fn take_notifications(pool: &SqlitePool) -> Result<Vec<Job>, sqlx::Error> {
    let rows: Vec<(String, String, i32, String, String, String, String, Option<String>, Option<String>, i32, String, i64, String)> =
        sqlx::query_as(
            r#"UPDATE jobs SET notified = 1
               WHERE notified = 0 AND status IN ('done', 'failed')
               RETURNING id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash"#,
        ).fetch_all(pool).await?;

    Ok(rows.into_iter().map(
        |(id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash)| Job {
            id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash,
        },
    ).collect())
}

/// Update a job's progress (0-100) and human-readable stage label.
pub async fn update_progress(pool: &SqlitePool, id: &str, progress: i32, stage: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE jobs SET progress = ?, stage = ?, updated_at = ? WHERE id = ?")
        .bind(progress)
        .bind(stage)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

/// Return all currently processing jobs (for polling progress broadcasts).
pub async fn list_processing(pool: &SqlitePool) -> Result<Vec<Job>, sqlx::Error> {
    let rows: Vec<(String, String, i32, String, String, String, String, Option<String>, Option<String>, i32, String, i64, String)> =
        sqlx::query_as(
            r#"SELECT id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash
               FROM jobs WHERE status = 'processing'"#,
        ).fetch_all(pool).await?;
    Ok(rows.into_iter().map(
        |(id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash)| Job {
            id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash,
        },
    ).collect())
}

pub async fn get_job(pool: &SqlitePool, id: &str) -> Result<Option<Job>, sqlx::Error> {
    let row: Option<(String, String, i32, String, String, String, String, Option<String>, Option<String>, i32, String, i64, String)> =
        sqlx::query_as(
            r#"SELECT id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash
               FROM jobs WHERE id = ?"#,
        ).bind(id).fetch_optional(pool).await?;
    Ok(row.map(|(id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash)| Job {
        id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms, source_hash,
    }))
}

pub async fn count_pending(pool: &SqlitePool) -> i64 {
    let r: Result<(i64,), _> = sqlx::query_as(
        "SELECT COUNT(*) FROM jobs WHERE status IN ('pending','processing')",
    )
    .fetch_one(pool)
    .await;
    r.map(|x| x.0).unwrap_or(0)
}

/// Average transcode duration of recently completed jobs (ms), for ETA.
pub async fn average_duration_ms(pool: &SqlitePool) -> i64 {
    let r: Result<(i64,), _> = sqlx::query_as(
        "SELECT COALESCE(AVG(duration_ms), 0) FROM (SELECT duration_ms FROM jobs WHERE status='done' AND duration_ms > 0 ORDER BY created_at DESC LIMIT 20)",
    ).fetch_one(pool).await;
    r.map(|x| x.0).unwrap_or(0)
}

/// Keep only the most recent `keep` SUCCESSFUL jobs so the table stays bounded.
/// Failed jobs are NEVER pruned — the operator needs the file name, error and
/// raw source to recover a photo that could not be decoded. Active jobs are
/// always kept too.
pub async fn prune(pool: &SqlitePool, keep: i64) -> Result<u64, sqlx::Error> {
    let r = sqlx::query(
        r#"DELETE FROM jobs WHERE status = 'done' AND id NOT IN (
               SELECT id FROM jobs WHERE status = 'done'
               ORDER BY created_at DESC LIMIT ?
           )"#,
    ).bind(keep).execute(pool).await?;
    Ok(r.rows_affected())
}

#[cfg(test)]
mod jobs_test {
    use super::*;
    use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
    use std::str::FromStr;
    use crate::db::DbPool;

    async fn mem_pool() -> DbPool {
        let opts = SqliteConnectOptions::from_str("sqlite::memory:")
            .unwrap()
            .create_if_missing(true);
        let pool = SqlitePoolOptions::new().max_connections(1).connect_with(opts).await.unwrap();
        init_jobs(&pool).await.unwrap();
        pool
    }

    #[tokio::test]
    async fn enqueue_and_claim_is_fifo() {
        let pool = mem_pool().await;
        enqueue(&pool, "j1", "/raw/1.png", "1.png", "a", "[]", "").await.unwrap();
        enqueue(&pool, "j2", "/raw/2.png", "2.png", "b", "[]", "").await.unwrap();
        let a = claim(&pool).await.unwrap().unwrap();
        let b = claim(&pool).await.unwrap().unwrap();
        assert_eq!(a.id, "j1");
        assert_eq!(b.id, "j2");
        assert!(claim(&pool).await.unwrap().is_none());
    }

    #[tokio::test]
    async fn recover_orphans_resets_processing_to_pending() {
        let pool = mem_pool().await;
        let _ = pool;
        // claim sets a job to processing; recover must put it back
        enqueue(&pool, "j1", "/raw/1.png", "1.png", "a", "[]", "").await.unwrap();
        let _claimed = claim(&pool).await.unwrap().unwrap();
        let n = recover_orphans(&pool).await.unwrap();
        assert_eq!(n, 1);
        let again = claim(&pool).await.unwrap().unwrap();
        assert_eq!(again.id, "j1");
    }

    #[tokio::test]
    async fn mark_failed_retries_then_gives_up() {
        let pool = mem_pool().await;
        enqueue(&pool, "j1", "/raw/1.png", "1.png", "a", "[]", "").await.unwrap();
        for _ in 0..2 {
            let _ = claim(&pool).await.unwrap().unwrap();
            mark_failed(&pool, "j1", "boom").await.unwrap();
            assert_eq!(get_job(&pool, "j1").await.unwrap().unwrap().status, "pending");
        }
        let _ = claim(&pool).await.unwrap().unwrap();
        mark_failed(&pool, "j1", "boom").await.unwrap();
        assert_eq!(get_job(&pool, "j1").await.unwrap().unwrap().status, "failed");
        assert!(claim(&pool).await.unwrap().is_none());
    }

    #[tokio::test]
    async fn find_active_by_source_hash_returns_in_flight_job() {
        let pool = mem_pool().await;
        enqueue(&pool, "j1", "/raw/1.png", "1.png", "", "[]", "abc123").await.unwrap();
        let found = find_active_by_source_hash(&pool, "abc123").await.unwrap();
        assert_eq!(found.as_deref(), Some("j1"));
        assert_eq!(find_active_by_source_hash(&pool, "none").await.unwrap(), None);
        // Once done, it is no longer "active".
        mark_done(&pool, "j1", "/uploads/x.webp", 10).await.unwrap();
        assert_eq!(find_active_by_source_hash(&pool, "abc123").await.unwrap(), None);
    }

    #[tokio::test]
    async fn mark_failed_permanent_does_not_retry() {
        let pool = mem_pool().await;
        enqueue(&pool, "j1", "/raw/1.png", "1.png", "a", "[]", "").await.unwrap();
        let _ = claim(&pool).await.unwrap().unwrap();
        mark_failed_permanent(&pool, "j1", "too large").await.unwrap();
        let job = get_job(&pool, "j1").await.unwrap().unwrap();
        assert_eq!(job.status, "failed");
        assert_eq!(job.error.as_deref(), Some("too large"));
        assert!(claim(&pool).await.unwrap().is_none());
    }

    #[tokio::test]
    async fn prune_keeps_only_recent_finished() {
        let pool = mem_pool().await;
        for i in 0..5 {
            let id = format!("j{}", i);
            enqueue(&pool, &id, "/raw/x.png", "x.png", "", "[]", "").await.unwrap();
            mark_done(&pool, &id, "/uploads/x.webp", 100).await.unwrap();
            tokio::time::sleep(std::time::Duration::from_millis(2)).await;
        }
        let removed = prune(&pool, 2).await.unwrap();
        assert_eq!(removed, 3);
    }

    #[tokio::test]
    async fn prune_never_deletes_failed_jobs() {
        let pool = mem_pool().await;
        for i in 0..5 {
            let id = format!("fail{}", i);
            enqueue(&pool, &id, "/raw/x.dng", "x.dng", "", "[]", "").await.unwrap();
            mark_failed_permanent(&pool, &id, "no preview").await.unwrap();
        }
        let removed = prune(&pool, 1).await.unwrap();
        assert_eq!(removed, 0, "failed jobs must be retained for recovery");
        let failed: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM jobs WHERE status = 'failed'")
            .fetch_one(&pool).await.unwrap();
        assert_eq!(failed, 5);
    }
}
