use crate::AppState;
use axum::Router;

mod health;
mod config;
mod logs;
mod images;
mod upload;
mod serve;
pub mod ws;

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/api/health", axum::routing::get(health::health))
        .route("/api/logs", axum::routing::post(logs::ingest_logs))
        .route("/api/config", axum::routing::get(config::get_config).patch(config::patch_config))
        .route("/api/playlist", axum::routing::get(images::playlist))
        .route("/api/images", axum::routing::post(images::create_image))
        .route("/api/images/{id}", axum::routing::patch(images::update_image).delete(images::delete_image))
        .route("/api/upload", axum::routing::post(upload::upload_image))
        .route("/api/jobs/count", axum::routing::get(upload::job_count))
        .route("/api/jobs", axum::routing::get(upload::list_jobs))
        .route("/api/jobs/{id}", axum::routing::get(upload::job_status))
        .route("/uploads/{name}", axum::routing::get(serve::serve_upload))
        .route("/uploads/thumbs/{name}", axum::routing::get(serve::serve_thumb))
        .route("/api/ws", axum::routing::get(ws::ws_handler))
        .with_state(state)
}
