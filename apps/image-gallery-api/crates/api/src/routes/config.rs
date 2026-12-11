use axum::{extract::State, http::StatusCode, Json};
use gallery_shared::db;
use serde::Deserialize;
use crate::AppState;
use gallery_shared::GalleryConfig;

#[derive(Deserialize)]
pub struct PatchConfigInput {
    pub title: Option<String>,
    pub subtitle: Option<String>,
}

fn clean(s: &str, max: usize) -> String {
    s.trim().split_whitespace().collect::<Vec<_>>().join(" ").chars().take(max).collect()
}

pub async fn get_config(State(s): State<AppState>) -> Result<Json<GalleryConfig>, StatusCode> {
    let title = db::get_setting(&s.db, "title").await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .unwrap_or_else(|| "Aperture".into());
    let subtitle = db::get_setting(&s.db, "subtitle").await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .unwrap_or_else(|| "A quiet collection of light, texture, and place.".into());
    let images = db::list_images(&s.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(GalleryConfig { title, subtitle, images }))
}

pub async fn patch_config(
    State(s): State<AppState>, Json(input): Json<PatchConfigInput>,
) -> Result<Json<GalleryConfig>, StatusCode> {
    if let Some(t) = input.title.filter(|t| !t.trim().is_empty()) {
        db::set_setting(&s.db, "title", &clean(&t, 60)).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    }
    if let Some(sub) = input.subtitle {
        db::set_setting(&s.db, "subtitle", &clean(&sub, 160)).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    }
    get_config(State(s)).await
}
