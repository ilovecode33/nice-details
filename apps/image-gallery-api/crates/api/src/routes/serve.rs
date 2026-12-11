use axum::{
    extract::{Path, State},
    http::{header, StatusCode},
    response::Response,
};
use gallery_shared::paths;
use crate::AppState;

/// Serve the full-quality gallery WebP: /uploads/<hash>.webp
pub async fn serve_upload(
    State(s): State<AppState>,
    Path(name): Path<String>,
) -> Result<Response, StatusCode> {
    if !paths::is_safe_filename(&name) || name.contains('/') {
        return Err(StatusCode::NOT_FOUND);
    }
    let src = format!("/uploads/{}", name);
    let path = paths::upload_path(&src, &s.config.upload_dir).ok_or(StatusCode::NOT_FOUND)?;
    if !path.exists() { return Err(StatusCode::NOT_FOUND); }

    let ext = name.rsplit('.').next().unwrap_or("").to_lowercase();
    let ctype = match ext.as_str() {
        "jpg" | "jpeg" => "image/jpeg", "png" => "image/png", "webp" => "image/webp",
        "gif" | "avif" | "jxl" => return Err(StatusCode::NOT_FOUND), // only WebP is stored
        _ => "application/octet-stream",
    };
    let bytes = std::fs::read(&path).map_err(|_| StatusCode::NOT_FOUND)?;
    Ok(Response::builder()
        .header(header::CONTENT_TYPE, ctype)
        .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
        .body(bytes.into()).unwrap())
}

/// Serve the small console thumbnail: /uploads/thumbs/<hash>.webp
/// This is a separate artifact produced by the worker, not a resize of the
/// gallery image — the console and the display never share a URL.
pub async fn serve_thumb(
    State(s): State<AppState>,
    Path(name): Path<String>,
) -> Result<Response, StatusCode> {
    if !paths::is_safe_filename(&name) || name.contains('/') {
        return Err(StatusCode::NOT_FOUND);
    }
    let thumb_dir = std::path::Path::new(&s.config.thumb_dir);
    let path = thumb_dir.join(&name);
    if !path.exists() { return Err(StatusCode::NOT_FOUND); }
    let bytes = std::fs::read(&path).map_err(|_| StatusCode::NOT_FOUND)?;
    Ok(Response::builder()
        .header(header::CONTENT_TYPE, "image/webp")
        .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
        .body(bytes.into()).unwrap())
}
