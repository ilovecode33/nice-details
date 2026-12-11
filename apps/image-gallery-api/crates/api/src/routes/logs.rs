//! Frontend log ingestion endpoint.
//!
//! The browser sends batched log entries to `POST /api/logs`. We validate and
//! re-emit them through `tracing` so they land in the same rotating files as
//! backend logs, prefixed with `[frontend]` and the source location.

use axum::{extract::State, http::StatusCode, Json};
use crate::AppState;
use serde::Deserialize;
use std::sync::atomic::{AtomicU64, Ordering};

#[derive(Debug, Deserialize)]
pub struct LogEntry {
    #[serde(default = "default_level")]
    level: String,
    message: String,
    #[serde(default)]
    source: Option<String>,
}

fn default_level() -> String { "info".into() }

#[derive(Debug, Deserialize)]
pub struct LogBatch {
    entries: Vec<LogEntry>,
}

/// Total entries accepted this process (a cheap backpressure counter).
static ACCEPTED: AtomicU64 = AtomicU64::new(0);
const MAX_BATCH: usize = 50;
const MAX_MESSAGE: usize = 2000;
const MAX_ENTRIES_PER_MINUTE: u64 = 600;
static WINDOW_START_MS: AtomicU64 = AtomicU64::new(0);
static WINDOW_COUNT: AtomicU64 = AtomicU64::new(0);

fn allowed(count: usize) -> bool {
    if count == 0 || count > MAX_BATCH { return false; }
    let now = chrono::Utc::now().timestamp_millis() as u64;
    let mut start = WINDOW_START_MS.load(Ordering::Relaxed);
    if start == 0 || now.saturating_sub(start) > 60_000 {
        WINDOW_START_MS.store(now, Ordering::Relaxed);
        WINDOW_COUNT.store(0, Ordering::Relaxed);
        start = now;
    }
    let _ = start;
    WINDOW_COUNT.fetch_add(1, Ordering::Relaxed) < MAX_ENTRIES_PER_MINUTE
}

pub async fn ingest_logs(
    State(_s): State<AppState>,
    Json(batch): Json<LogBatch>,
) -> Result<StatusCode, StatusCode> {
    if !allowed(batch.entries.len()) {
        return Err(StatusCode::TOO_MANY_REQUESTS);
    }
    for entry in batch.entries {
        if entry.message.is_empty() || entry.message.len() > MAX_MESSAGE {
            continue;
        }
        let src = entry.source.unwrap_or_default();
        let src = if src.len() > 120 { &src[..120] } else { &src };
        let line = format!("[frontend] {} {}", src, entry.message);
        match entry.level.as_str() {
            "error" => tracing::error!(target: "gallery_api", "{}", line),
            "warn" => tracing::warn!(target: "gallery_api", "{}", line),
            "debug" => tracing::debug!(target: "gallery_api", "{}", line),
            _ => tracing::info!(target: "gallery_api", "{}", line),
        }
        ACCEPTED.fetch_add(1, Ordering::Relaxed);
    }
    Ok(StatusCode::NO_CONTENT)
}
