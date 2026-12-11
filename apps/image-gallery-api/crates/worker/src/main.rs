//! Transcode worker: consumes jobs from the SQLite queue, converts images to
//! WebP with downsampling and pre-generated thumbnails, updates the DB, then
//! marks the job done. Built in release for fast image processing.
//!
//! Single-threaded by design to keep the memory footprint bounded. The old
//! thread-pool approach decoded several full-resolution images at once and
//! could blow past 16 GB on large uploads. Now one job is processed at a time,
//! and each image is downsampled with `thumbnail()` (block sampling) so the
//! full-resolution buffer is dropped as early as possible.

mod dng;

use gallery_shared::db::{self, DbPool};
use gallery_shared::jobs::{self, Job};
use gallery_shared::{Config, GalleryImage};
use image::{ImageFormat, ImageReader};
use sha2::{Digest, Sha256};
use std::io::Cursor;
use std::time::Duration;

const MAX_DIMENSION: u32 = 2048;
const THUMB_WIDTH: u32 = 240;

/// A failed job either gets retried (transient I/O / codec error) or is
/// rejected outright (a deterministic input we can never process).
struct JobError {
    message: String,
    retryable: bool,
}

impl JobError {
    fn retryable(message: impl Into<String>) -> Self {
        Self { message: message.into(), retryable: true }
    }
    fn permanent(message: impl Into<String>) -> Self {
        Self { message: message.into(), retryable: false }
    }
}

impl From<String> for JobError {
    fn from(message: String) -> Self { Self::retryable(message) }
}

#[tokio::main]
async fn main() {
    // "Single-threaded worker" refers to jobs, but jxl-oxide AND the image
    // crate both enable Rayon by default. Without this, decoding one image
    // can spawn a thread per core (that is the load ~7 on an 8-core box).
    // Cap it to one unless explicitly overridden.
    if std::env::var_os("RAYON_NUM_THREADS").is_none() {
        // SAFETY: startup only, before any Rayon pool exists, while this
        // process still has a single thread.
        unsafe { std::env::set_var("RAYON_NUM_THREADS", "1") };
    }
    gallery_shared::logging::init("worker", "gallery_worker=info");

    let config = Config::from_env();
    for dir in [&config.upload_dir, &config.raw_dir, &config.thumb_dir] {
        let _ = std::fs::create_dir_all(dir);
    }

    let db = db::init_db(&config.database_path).await.expect("failed to init database");
    tracing::info!("Database ready at {}", config.database_path);

    // Recover jobs left in `processing` by a previous worker that was killed
    // mid-transcode; otherwise they would never be retried.
    match jobs::recover_orphans(&db).await {
        Ok(n) if n > 0 => tracing::info!("Recovered {} orphaned jobs", n),
        _ => {}
    }

    // Backfill dimensions for images stored before width/height were tracked.
    // Reading only headers is cheap and avoids forcing a full re-upload.
    match backfill_dimensions(&db, &config).await {
        Ok(n) if n > 0 => tracing::info!("Backfilled dimensions for {} images", n),
        _ => {}
    }

    // Backfill the dedicated console-thumbnail path for legacy images.
    match backfill_thumb_src(&db, &config.thumb_dir).await {
        Ok(n) if n > 0 => tracing::info!("Backfilled console thumbnail paths for {} images", n),
        _ => {}
    }

    tracing::info!(
        "Starting limited worker (poll {}ms, rayon threads={}, max input={} MP, delay {}ms)",
        config.poll_interval_ms,
        std::env::var("RAYON_NUM_THREADS").unwrap_or_else(|_| "auto".into()),
        config.max_input_megapixels,
        config.job_delay_ms,
    );

    loop {
        match jobs::claim(&db).await {
            Ok(Some(job)) => {
                let job_id = job.id.clone();
                let started = std::time::Instant::now();
                let outcome = process_job(&job, &db, &config).await;
                let duration_ms = started.elapsed().as_millis() as i64;
                match outcome {
                    Ok(src) => {
                        let _ = jobs::update_progress(&db, &job_id, 100, "done").await;
                        let _ = jobs::mark_done(&db, &job_id, &src, duration_ms).await;
                        tracing::info!("job {} done in {}ms -> {}", job_id, duration_ms, src);
                    }
                    Err(e) => {
                        tracing::error!("job {} failed: {}", job_id, e.message);
                        // Keep the raw upload on failure. Deleting it here used
                        // to make every retry fail with "No such file or
                        // directory" and destroyed the only copy of a photo the
                        // operator may still want to recover or re-convert.
                        if e.retryable {
                            let _ = jobs::mark_failed(&db, &job_id, &e.message).await;
                        } else {
                            let _ = jobs::mark_failed_permanent(&db, &job_id, &e.message).await;
                        }
                    }
                }
                // Deliberate breather between jobs so a big backlog cannot
                // pin the CPU / raise the load average indefinitely.
                if config.job_delay_ms > 0 {
                    tokio::time::sleep(Duration::from_millis(config.job_delay_ms)).await;
                }
            }
            Ok(None) => tokio::time::sleep(Duration::from_millis(config.poll_interval_ms)).await,
            Err(e) => {
                tracing::warn!("claim failed: {}", e);
                tokio::time::sleep(Duration::from_millis(config.poll_interval_ms)).await;
            }
        }
    }
}

/// Read image headers (no full decode) for legacy rows lacking dimensions and
/// store their size so the display can size frames by the real aspect ratio.
async fn backfill_dimensions(db: &DbPool, config: &Config) -> Result<usize, String> {
    let images = db::list_images_without_dimensions(db)
        .await
        .map_err(|e| e.to_string())?;
    let mut count = 0;
    for img in images {
        let path = match gallery_shared::paths::upload_path(&img.src, &config.upload_dir) {
            Some(p) => p,
            None => continue,
        };
        let raw = match std::fs::read(&path) {
            Ok(b) => b,
            Err(_) => continue,
        };
        let is_jxl = img.src.to_lowercase().ends_with(".jxl");
        if let Ok((w, h)) = image_dimensions(&raw, is_jxl, false) {
            if w > 0 && h > 0 && (w as u64) * (h as u64) <= config.max_input_megapixels.saturating_mul(1_000_000) {
                let _ = db::set_image_dimensions(db, &img.id, w as i32, h as i32).await;
                count += 1;
            }
        }
    }
    Ok(count)
}

/// Backfill console thumbnail paths for legacy images.
///
/// Old thumbnails were named `<hash>-240.webp` and served via `?w=240`.
/// The new layout uses a dedicated path `<hash>.webp` under thumb_dir. For
/// each legacy thumbnail we copy it to the new name (keeping the old one) and
/// point `thumb_src` at the dedicated path. Idempotent: re-running is cheap.
async fn backfill_thumb_src(db: &DbPool, thumb_dir: &str) -> Result<usize, String> {
    let images = db::list_all_images(db).await.map_err(|e| e.to_string())?;
    let mut count = 0;
    for img in images {
        let gallery_name = img.src.rsplit('/').next().unwrap_or("");
        if gallery_name.is_empty() { continue; }
        let stem = gallery_name.rsplit_once('.').map(|(s, _)| s).unwrap_or(gallery_name);
        let new_name = format!("{}.webp", stem);
        let old_name = format!("{}-240.webp", stem);
        let dir = std::path::Path::new(thumb_dir);
        let new_path = dir.join(&new_name);
        let old_path = dir.join(&old_name);
        // Skip rows already pointing at an existing dedicated thumbnail.
        let expected = format!("/uploads/thumbs/{}", new_name);
        if img.thumb_src == expected && new_path.exists() { continue; }
        // Copy legacy `-240.webp` to the dedicated path if needed.
        if !new_path.exists() && old_path.exists() {
            let _ = std::fs::copy(&old_path, &new_path);
        }
        if new_path.exists() {
            let _ = db::set_image_thumb_src(db, &img.id, &expected).await;
            count += 1;
        }
    }
    Ok(count)
}

async fn process_job(job: &Job, db: &DbPool, config: &Config) -> Result<String, JobError> {
    // 1. Read the fully-uploaded raw file.
    let _ = jobs::update_progress(db, &job.id, 10, "Reading…").await;
    let raw = std::fs::read(&job.raw_path).map_err(|e| format!("read raw: {}", e))?;
    let lower = job.filename.to_lowercase();
    let is_jxl = lower.ends_with(".jxl");
    let is_dng = lower.ends_with(".dng");

    // A DNG without an embedded JPEG preview contains RAW sensor data that the
    // `image` crate cannot decode. Fail permanently with an actionable message
    // instead of a confusing "Tiff: unknown photometric interpretation", and
    // retrying 3 times can never help. Keep the raw file for recovery.
    if is_dng && dng::extract_jpeg_preview(&raw).is_none() {
        let has_standard_format = matches!(image::guess_format(&raw), Ok(f) if f != ImageFormat::Tiff);
        if !has_standard_format {
            return Err(JobError::permanent(
                "DNG has no embedded JPEG preview and its RAW data cannot be decoded. Please export it as JPEG before uploading.",
            ));
        }
    }

    // 2. Header-only dimension check BEFORE decoding. This is the step that
    //    actually bounds peak memory — once a decompression bomb is decoded
    //    the damage is already done. Permanent: retrying won't make it smaller.
    let _ = jobs::update_progress(db, &job.id, 18, "Checking…").await;
    let (width, height) = image_dimensions(&raw, is_jxl, is_dng)?;
    check_dimensions(width, height, config.max_input_megapixels)?;

    // 3. Decode. For JXL the rayon pool was capped at startup, so this stays
    //    at one thread no matter how many cores the host has.
    let _ = jobs::update_progress(db, &job.id, 25, "Decoding…").await;
    let full = decode(&raw, is_jxl, is_dng)?;
    drop(raw); // raw bytes are no longer needed

    // 3. Downsample with `thumbnail()` — block sampling avoids allocating a
    //    full-size intermediate. Convert to RGB8 to use 3 bytes/pixel instead
    //    of 4, and drop the (possibly huge) decoded image immediately after.
    let _ = jobs::update_progress(db, &job.id, 55, "Resizing…").await;
    let (tw, th) = fit_dimensions(full.width(), full.height(), MAX_DIMENSION);
    let small = full.thumbnail(tw, th).into_rgb8();
    drop(full); // ← free the full-resolution buffer before encoding

    // Store downsampled dimensions: the display uses the real aspect ratio to
    // size frames so portraits never overflow the vertical safe band.
    let (img_w, img_h) = (small.width() as i32, small.height() as i32);

    // 4. Encode the main WebP and the thumbnail from the already-small image.
    let _ = jobs::update_progress(db, &job.id, 80, "Encoding…").await;
    let (output, thumb) = encode(&small);
    drop(small);

    let mut hasher = Sha256::new();
    hasher.update(&output);
    let hash = hex::encode(hasher.finalize());

    // 5. Persist results.
    let _ = jobs::update_progress(db, &job.id, 95, "Saving…").await;
    let filename = format!("{}.webp", hash);
    let dest = std::path::Path::new(&config.upload_dir).join(&filename);
    if !dest.exists() {
        std::fs::write(&dest, &output).map_err(|e| format!("write output: {}", e))?;
    }
    drop(output);

    // Console thumbnail on its own path — /uploads/thumbs/<hash>.webp.
    // The gallery WebP and the console thumb are separate artifacts with
    // separate URLs; no query-string resizing is involved.
    let thumb_name = format!("{}.webp", hash);
    let thumb_src = format!("/uploads/thumbs/{}", thumb_name);
    if let Some(thumb_bytes) = thumb {
        let tdir = std::path::Path::new(&config.thumb_dir);
        std::fs::create_dir_all(tdir).map_err(|e| format!("mkdir thumb: {}", e))?;
        let tpath = tdir.join(&thumb_name);
        if !tpath.exists() { std::fs::write(&tpath, &thumb_bytes).ok(); }
    }

    let src = format!("/uploads/{}", filename);

    // Deduplicate: if an image with this src already exists, reuse it. Backfill
    // its source_hash so future uploads of the same original bytes are caught
    // at upload time (not here in the worker).
    if let Some(existing) = db::get_image_by_src(db, &src).await.map_err(|e| e.to_string())? {
        if existing.source_hash.is_empty() && !job.source_hash.is_empty() {
            let _ = db::set_image_source_hash(db, &existing.id, &job.source_hash).await;
        }
        return Ok(existing.src);
    }

    let tags: Vec<String> = serde_json::from_str(&job.tags).unwrap_or_default();
    let image = GalleryImage::new(src.clone(), job.title.clone(), String::new(), tags, img_w, img_h, thumb_src, job.source_hash.clone());
    db::insert_image(db, &image).await.map_err(|e| e.to_string())?;

    let _ = std::fs::remove_file(&job.raw_path);

    Ok(src)
}

/// Scale (w, h) so the longest side is at most `max`, preserving aspect ratio.
fn fit_dimensions(w: u32, h: u32, max: u32) -> (u32, u32) {
    let longest = w.max(h);
    if longest <= max {
        return (w, h);
    }
    let scale = max as f64 / longest as f64;
    (
        (w as f64 * scale).round().max(1.0) as u32,
        (h as f64 * scale).round().max(1.0) as u32,
    )
}

/// For DNGs, prefer the embedded JPEG preview when present. A `.dng` file can
/// also be plain JPEG data with a misleading extension (common when exporting
/// from Apple Photos) — in that case no TIFF preview is found and the raw bytes
/// are decoded directly.
fn dng_source<'a>(raw: &'a [u8], is_dng: bool) -> &'a [u8] {
    if is_dng {
        if let Some(preview) = dng::extract_jpeg_preview(raw) {
            return preview;
        }
    }
    raw
}

/// Read only the header to learn the dimensions — no pixel buffer allocated.
/// `image` handles the common formats; JXL needs jxl-oxide's container parser.
fn image_dimensions(raw: &[u8], is_jxl: bool, is_dng: bool) -> Result<(u32, u32), JobError> {
    if is_jxl {
        let img = jxl_oxide::JxlImage::read_with_defaults(Cursor::new(raw))
            .map_err(|e| JobError::retryable(format!("jxl header: {}", e)))?;
        Ok((img.width(), img.height()))
    } else {
        let source = dng_source(raw, is_dng);
        let reader = ImageReader::new(Cursor::new(source))
            .with_guessed_format()
            .map_err(|e| JobError::retryable(format!("format sniff: {}", e)))?;
        reader.into_dimensions().map_err(|e| JobError::retryable(format!("read dimensions: {}", e)))
    }
}

/// Reject decompression bombs before they are ever decoded. Returns a
/// non-retryable error so the job is failed in one pass instead of three.
fn check_dimensions(w: u32, h: u32, max_megapixels: u64) -> Result<(), JobError> {
    let pixels = (w as u64).saturating_mul(h as u64);
    let limit = max_megapixels.saturating_mul(1_000_000);
    if pixels > limit {
        return Err(JobError::permanent(format!(
            "Image too large: {}x{} ({} MP) exceeds the {} MP limit",
            w, h, pixels / 1_000_000, max_megapixels
        )));
    }
    Ok(())
}

/// Decode JXL via jxl-oxide, or a standard format (incl. a DNG's embedded
/// JPEG preview) via the image crate.
fn decode(raw: &[u8], is_jxl: bool, is_dng: bool) -> Result<image::DynamicImage, JobError> {
    if is_jxl {
        use jxl_oxide::integration::JxlDecoder;
        let cursor = Cursor::new(raw);
        let decoder = JxlDecoder::new(cursor).map_err(|e| JobError::retryable(format!("jxl decoder: {}", e)))?;
        image::DynamicImage::from_decoder(decoder).map_err(|e| JobError::retryable(format!("jxl decode: {}", e)))
    } else {
        let preview = if is_dng { dng::extract_jpeg_preview(raw) } else { None };
        let source = preview.unwrap_or(raw);
        image::load_from_memory(source).map_err(|e| {
            if is_dng && preview.is_none() {
                // No embedded JPEG preview and the bytes aren't a decodable
                // standard image — this is RAW sensor data we cannot process.
                // Permanent: retrying the same file can never succeed.
                JobError::permanent(format!(
                    "DNG has no embedded JPEG preview and its RAW data cannot be decoded ({}). Please export it as JPEG before uploading.", e
                ))
            } else {
                JobError::retryable(format!("decode: {}", e))
            }
        })
    }
}

/// Encode WebP + thumbnail from an already-downsampled RGB8 image.
fn encode(small: &image::RgbImage) -> (Vec<u8>, Option<Vec<u8>>) {
    let img = image::DynamicImage::ImageRgb8(small.clone());

    let mut full = Vec::new();
    if img.write_to(&mut Cursor::new(&mut full), ImageFormat::WebP).is_err() {
        return (Vec::new(), None);
    }

    let (tw, th) = fit_dimensions(small.width(), small.height(), THUMB_WIDTH);
    let thumb_img = img.thumbnail(tw, th);
    let mut thumb = Vec::new();
    thumb_img.write_to(&mut Cursor::new(&mut thumb), ImageFormat::WebP).ok();

    (full, if thumb.is_empty() { None } else { Some(thumb) })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dimension_guard_allows_normal_photos() {
        // 48 MP iPhone/DSLR photo must pass under the 150 MP default.
        assert!(check_dimensions(8000, 6000, 100).is_ok());
        assert!(check_dimensions(4000, 3000, 100).is_ok());
    }

    #[test]
    fn dimension_guard_rejects_bombs_without_retry() {
        let err = check_dimensions(20000, 20000, 100).unwrap_err();
        assert!(!err.retryable);
        assert!(err.message.contains("400 MP"));
    }

    #[test]
    fn dimension_guard_is_configurable() {
        assert!(check_dimensions(4000, 3000, 12).is_ok());
        assert!(check_dimensions(4000, 3000, 10).is_err());
    }
}
