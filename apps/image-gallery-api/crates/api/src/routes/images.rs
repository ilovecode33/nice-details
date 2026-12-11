use axum::{extract::{Path, Query, State}, http::StatusCode, Json};
use gallery_shared::{db, paths, GalleryImage};
use serde::Deserialize;
use serde_json::json;
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateImageInput {
    pub src: String,
    pub title: Option<String>,
    pub description: Option<String>,
    pub tags: Option<serde_json::Value>,
}

#[derive(Deserialize)]
pub struct PatchImageInput {
    pub title: Option<String>,
    pub description: Option<String>,
    pub tags: Option<serde_json::Value>,
}

fn clean(s: &str, max: usize) -> String {
    s.trim().split_whitespace().collect::<Vec<_>>().join(" ").chars().take(max).collect()
}

fn clean_tags(v: &serde_json::Value) -> Vec<String> {
    let raw: Vec<String> = match v {
        serde_json::Value::Array(a) => a.iter().filter_map(|x| x.as_str().map(String::from)).collect(),
        serde_json::Value::String(s) => s.split(',').map(String::from).collect(),
        _ => vec![],
    };
    let mut tags: Vec<String> = raw.iter().map(|t| clean(t, 24).to_lowercase()).filter(|t| !t.is_empty()).collect();
    tags.sort(); tags.dedup(); tags.truncate(8); tags
}

fn allowed_src(s: &str) -> bool {
    s.starts_with("http://") || s.starts_with("https://") || s.starts_with("/uploads/")
}

#[derive(Deserialize)]
pub struct PlaylistQuery {
    pub count: Option<usize>,
}

/// Next random batch for the Photo Wall. Played photos may appear again — the
/// caller only asks for "the next batch", not a no-repeat shuffle bag.
pub async fn playlist(
    State(s): State<AppState>,
    Query(q): Query<PlaylistQuery>,
) -> Result<Json<Vec<GalleryImage>>, StatusCode> {
    let count = q.count.unwrap_or(16).clamp(1, 64) as i64;
    let images = db::list_random_images(&s.db, count)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(images))
}

pub async fn create_image(State(s): State<AppState>, Json(input): Json<CreateImageInput>) -> Result<Json<GalleryImage>, StatusCode> {
    let src = clean(&input.src, 2048);
    if src.is_empty() || !allowed_src(&src) { return Err(StatusCode::BAD_REQUEST); }
    let image = GalleryImage::new(
        src,
        input.title.map(|t| clean(&t, 80)).unwrap_or_default(),
        input.description.map(|d| clean(&d, 400)).unwrap_or_default(),
        input.tags.as_ref().map(clean_tags).unwrap_or_default(),
        0, 0, // dimensions unknown for URL-added images; measured on load
        String::new(), // no console thumbnail for URL-added images
        String::new(), // no original-bytes hash for URL-added images
    );
    db::insert_image(&s.db, &image).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let _ = s.changed_tx.send(());
    Ok(Json(image))
}

pub async fn update_image(State(s): State<AppState>, Path(id): Path<String>, Json(input): Json<PatchImageInput>) -> Result<Json<GalleryImage>, StatusCode> {
    match db::update_image(
        &s.db, &id,
        input.title.map(|t| clean(&t, 80)),
        input.description.map(|d| clean(&d, 400)),
        input.tags.as_ref().map(clean_tags),
    ).await {
        Ok(Some(i)) => { let _ = s.changed_tx.send(()); Ok(Json(i)) },
        Ok(None) => Err(StatusCode::NOT_FOUND),
        Err(_) => Err(StatusCode::INTERNAL_SERVER_ERROR),
    }
}

pub async fn delete_image(State(s): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, StatusCode> {
    match db::delete_image(&s.db, &id).await {
        Ok(Some(image)) => {
            // Remove the main file and all generated thumbnails when no other
            // image record references the same src (content-addressed dedup).
            let orphan = db::count_images_by_src(&s.db, &image.src).await.unwrap_or(0) == 0;
            if let Some(path) = paths::upload_path(&image.src, &s.config.upload_dir) {
                if orphan && path.exists() {
                    let _ = std::fs::remove_file(&path);
                }
            }
            if orphan && !image.thumb_src.is_empty() {
                // thumb_src is a dedicated /uploads/thumbs/<hash>.webp path —
                // map it straight to the thumbnail directory.
                let name = image.thumb_src.rsplit('/').next().unwrap_or("");
                let tp = std::path::Path::new(&s.config.thumb_dir).join(name);
                if tp.exists() { let _ = std::fs::remove_file(&tp); }
            }
            let _ = s.changed_tx.send(());
            Ok(Json(json!({ "ok": true, "id": id })))
        }
        Ok(None) => Err(StatusCode::NOT_FOUND),
        Err(_) => Err(StatusCode::INTERNAL_SERVER_ERROR),
    }
}
