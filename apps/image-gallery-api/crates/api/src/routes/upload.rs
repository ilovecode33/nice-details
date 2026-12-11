use axum::{extract::{Multipart, Path, State}, http::StatusCode, Json};
use crate::AppState;
use gallery_shared::db;
use gallery_shared::jobs;
use serde_json::json;
use sha2::{Digest, Sha256};

const MAX_UPLOAD_BYTES: usize = 100 * 1024 * 1024;

fn clean(s: &str, max: usize) -> String {
    s.trim().split_whitespace().collect::<Vec<_>>().join(" ").chars().take(max).collect()
}

fn clean_tags(s: &str) -> Vec<String> {
    let mut tags: Vec<String> = s.split(',')
        .map(|t| clean(t, 24).to_lowercase())
        .filter(|t| !t.is_empty()).collect();
    tags.sort(); tags.dedup(); tags.truncate(8); tags
}

fn extension(mime: &str, filename: &str) -> Option<&'static str> {
    // Keep .dng as-is: the worker distinguishes a real TIFF-based DNG (it
    // extracts the embedded JPEG preview) from JPEG bytes mislabeled .dng.
    let m = match mime {
        "image/jpeg" => ".jpg", "image/png" => ".png", "image/webp" => ".webp",
        "image/gif" => ".gif", "image/avif" => ".avif", "image/jxl" => ".jxl",
        "image/x-adobe-dng" | "image/vnd.adobe.dng" | "image/dng" => ".dng", _ => "",
    };
    if !m.is_empty() { return Some(m); }
    let n = filename.to_lowercase();
    [(".dng", ".dng"),
     (".jpg", ".jpg"), (".jpeg", ".jpg"), (".png", ".png"), (".webp", ".webp"),
     (".gif", ".gif"), (".avif", ".avif"), (".jxl", ".jxl")]
        .into_iter().find(|(ext, _)| n.ends_with(ext)).map(|(_, e)| e)
}

/// Fast path: save the raw upload to disk, enqueue a transcode job, return 202.
/// The worker (separate release binary) does the CPU-heavy conversion.
pub async fn upload_image(
    State(s): State<AppState>,
    mut multipart: Multipart,
) -> Result<Json<serde_json::Value>, StatusCode> {
    let mut data: Option<Vec<u8>> = None;
    let (mut filename, mut mime, mut title, mut tags) =
        (String::new(), String::new(), String::new(), String::new());

    while let Some(field) = multipart.next_field().await.map_err(|_| StatusCode::BAD_REQUEST)? {
        match field.name().unwrap_or("") {
            "file" => {
                filename = field.file_name().unwrap_or("upload").to_string();
                mime = field.content_type().unwrap_or("").to_string();
                let bytes = field.bytes().await.map_err(|_| StatusCode::BAD_REQUEST)?;
                if bytes.is_empty() { return Err(StatusCode::BAD_REQUEST); }
                if bytes.len() > MAX_UPLOAD_BYTES { return Err(StatusCode::PAYLOAD_TOO_LARGE); }
                data = Some(bytes.to_vec());
            }
            "title" => { title = field.text().await.unwrap_or_default(); }
            "tags" => { tags = field.text().await.unwrap_or_default(); }
            _ => {}
        }
    }

    let bytes = data.ok_or(StatusCode::BAD_REQUEST)?;
    let ext = extension(&mime, &filename).ok_or(StatusCode::UNSUPPORTED_MEDIA_TYPE)?;

    // Upload-time dedup: hash the ORIGINAL bytes with SHA-256 (hex). If this
    // exact file was already transcoded, reuse it; if a job for it is already
    // in flight, reuse that job. Either way we never enqueue a duplicate job.
    let source_hash = hex::encode(Sha256::digest(&bytes));
    if let Some(image) = db::get_image_by_source_hash(&s.db, &source_hash)
        .await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    {
        tracing::info!("Dedup upload {} -> reused image {}", source_hash, image.id);
        return Ok(Json(json!({
            "status": "reused",
            "image": image,
        })));
    }
    if let Some(job_id) = jobs::find_active_by_source_hash(&s.db, &source_hash)
        .await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    {
        tracing::info!("Dedup upload {} -> active job {}", source_hash, job_id);
        return Ok(Json(json!({
            "job_id": job_id,
            "status": "already_queued",
            "queued": jobs::count_pending(&s.db).await,
        })));
    }

    // No existing image or in-flight job — save the raw file and enqueue once.
    let job_id = uuid::Uuid::new_v4().to_string();
    let raw_name = format!("{}{}", job_id, ext);
    let raw_path = std::path::Path::new(&s.config.raw_dir).join(&raw_name);
    std::fs::write(&raw_path, &bytes).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    jobs::enqueue(
        &s.db, &job_id,
        raw_path.to_string_lossy().as_ref(), &raw_name,
        &clean(&title, 80),
        &serde_json::to_string(&clean_tags(&tags)).unwrap_or_else(|_| "[]".into()),
        &source_hash,
    ).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    tracing::info!("Enqueued job {} ({} bytes, sha256={})", job_id, bytes.len(), source_hash);
    Ok(Json(json!({
        "job_id": job_id,
        "status": "queued",
        "queued": jobs::count_pending(&s.db).await,
    })))
}

pub async fn job_count(State(s): State<AppState>) -> Json<serde_json::Value> {
    Json(json!({ "pending": jobs::count_pending(&s.db).await }))
}

/// List all jobs (for the frontend to poll progress from the jobs table).
pub async fn list_jobs(State(s): State<AppState>) -> Result<Json<serde_json::Value>, StatusCode> {
    let rows: Vec<(String, String, i32, String, String, String, String, Option<String>, Option<String>, i32, String, i64)> =
        sqlx::query_as(
            r#"SELECT id, status, attempts, raw_path, filename, title, tags, result_src, error, progress, stage, duration_ms
               FROM jobs ORDER BY created_at DESC LIMIT 100"#,
        ).fetch_all(&s.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let jobs: Vec<serde_json::Value> = rows.into_iter().map(
        |(id, status, attempts, _raw_path, filename, _title, _tags, result_src, error, progress, stage, duration_ms)| json!({
            "id": id, "status": status, "attempts": attempts, "filename": filename,
            "progress": progress, "stage": stage, "resultSrc": result_src, "error": error,
            "durationMs": duration_ms,
        }),
    ).collect();
    Ok(Json(json!({
        "jobs": jobs,
        "avgDurationMs": jobs::average_duration_ms(&s.db).await,
    })))
}

pub async fn job_status(State(s): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, StatusCode> {
    let job = jobs::get_job(&s.db, &id).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .ok_or(StatusCode::NOT_FOUND)?;
    let image = match &job.result_src {
        Some(src) => db::get_image_by_src(&s.db, src).await.ok().flatten(),
        None => None,
    };
    Ok(Json(json!({ "status": job.status, "image": image, "error": job.error })))
}
