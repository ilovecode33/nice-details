mod routes;

use axum::{
    extract::{DefaultBodyLimit, Request},
    http::{header, HeaderValue, Uri},
    middleware::{self, Next},
    response::Response,
};
use gallery_shared::db::{self, DbPool};
use gallery_shared::jobs;
use gallery_shared::{Config, ImageReadyEvent, ShowerStatus};
use std::net::SocketAddr;
use tokio::sync::broadcast;
use crate::routes::ws::Room;
use tower_http::cors::CorsLayer;
use tower_http::services::{ServeDir, ServeFile};
use tower_http::trace::TraceLayer;

#[derive(Clone)]
pub struct AppState {
    pub db: DbPool,
    pub config: Config,
    /// Broadcasts image-ready events to connected WebSocket controllers.
    pub tx: broadcast::Sender<ImageReadyEvent>,
    /// Broadcasts shower status reports to controllers.
    pub status_tx: broadcast::Sender<ShowerStatus>,
    /// Broadcasts when the image collection changes (delete / update).
    pub changed_tx: broadcast::Sender<()>,
    pub room: Room,
}

#[tokio::main]
async fn main() {
    gallery_shared::logging::init("api", "gallery_api=info,tower_http=warn");

    let config = Config::from_env();
    tracing::info!("Starting gallery API on port {}", config.port);
    for dir in [&config.upload_dir, &config.raw_dir, &config.thumb_dir] {
        let _ = std::fs::create_dir_all(dir);
    }

    let db = db::init_db(&config.database_path).await.expect("failed to init database");
    tracing::info!("Database ready at {}", config.database_path);

    // Restore the operator's presentation config from the volume-mounted DB.
    let saved_room = db::load_room_state(&db).await.unwrap_or(None);
    if saved_room.is_some() {
        tracing::info!("Restored saved presentation config");
    }

    let (tx, _) = broadcast::channel::<ImageReadyEvent>(256);
    let (status_tx, _) = broadcast::channel::<ShowerStatus>(256);
    let (changed_tx, _) = broadcast::channel::<()>(64);
    let room = Room::new(db.clone(), saved_room);
    let state = AppState { db: db.clone(), config, tx, status_tx, changed_tx, room };

    // Forward finished jobs from the SQLite queue to WebSocket controllers.
    tokio::spawn(forward_notifications(db.clone(), state.tx.clone()));

    // Periodic cleanup of old jobs (keep the most recent 200 finished ones).
    tokio::spawn(async move {
        loop {
            match jobs::prune(&db, 200).await {
                Ok(n) if n > 0 => tracing::info!("Pruned {} old jobs", n),
                _ => {}
            }
            tokio::time::sleep(std::time::Duration::from_secs(3600)).await;
        }
    });

    let port = state.config.port;
    let dist = state.config.dist_dir.clone();
    let index = std::path::Path::new(&dist).join("index.html").to_string_lossy().to_string();
    let static_service = ServeDir::new(&dist).fallback(ServeFile::new(&index));

    let app = routes::router(state)
        .fallback_service(static_service)
        .layer(DefaultBodyLimit::max(100 * 1024 * 1024))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .layer(middleware::from_fn(cache_headers));

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    tracing::info!("API listening on {}", addr);
    axum::serve(listener, app).await.unwrap();
}

/// Content-hashed assets under /static/ can be cached forever; uploads can be
/// cached briefly. Everything else (index.html, version.json, /api/*) must
/// never be cached, otherwise browsers keep serving an old deployment.
async fn cache_headers(uri: Uri, request: Request, next: Next) -> Response {
    let value = if uri.path().starts_with("/static/") {
        "public, max-age=31536000, immutable"
    } else if uri.path().starts_with("/uploads/") {
        "public, max-age=86400"
    } else {
        "no-store"
    };
    let mut response = next.run(request).await;
    response.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static(value),
    );
    response
}

async fn forward_notifications(db: DbPool, tx: broadcast::Sender<ImageReadyEvent>) {
    loop {
        match jobs::take_notifications(&db).await {
            Ok(notifs) => {
                for job in notifs {
                    let event = ImageReadyEvent {
                        job_id: job.id.clone(),
                        image: if job.result_src.is_some() {
                            db::get_image_by_src(&db, job.result_src.as_ref().unwrap())
                                .await.ok().flatten()
                        } else { None },
                        error: job.error,
                    };
                    let _ = tx.send(event);
                }
            }
            Err(e) => tracing::warn!("notification poll failed: {}", e),
        }
        tokio::time::sleep(std::time::Duration::from_millis(500)).await;
    }
}
