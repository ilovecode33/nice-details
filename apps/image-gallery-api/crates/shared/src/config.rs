use std::env;
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct Config {
    pub port: u16,
    pub database_path: String,
    pub upload_dir: String,
    pub raw_dir: String,
    pub thumb_dir: String,
    pub dist_dir: String,
    pub poll_interval_ms: u64,
    /// Reject images larger than this many megapixels before decoding.
    /// Bounds peak RSS; a 150 MP RGBA buffer is ~600 MB before any codec overhead.
    pub max_input_megapixels: u64,
    /// Small pause after each transcode so a backlog does not saturate the host.
    pub job_delay_ms: u64,
}

impl Config {
    /// Resolve the project root. Works for `cargo run -p gallery-api` from the
    /// workspace root and for binaries run from anywhere.
    pub fn project_root() -> PathBuf {
        if let Ok(root) = env::var("ROOT_DIR") {
            return PathBuf::from(root);
        }
        // CARGO_MANIFEST_DIR for a crate = <root>/backend/crates/<crate>
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .and_then(|p| p.parent())
            .and_then(|p| p.parent())
            .expect("project root")
            .to_path_buf()
    }

    pub fn from_env() -> Self {
        let root = Self::project_root();
        let path = |sub: &str| root.join(sub).to_string_lossy().to_string();

        Self {
            port: env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(3001),
            database_path: env::var("DATABASE_PATH").unwrap_or_else(|_| path("backend/data/gallery.db")),
            upload_dir: env::var("UPLOAD_DIR").unwrap_or_else(|_| path("backend/data/uploads")),
            raw_dir: env::var("RAW_DIR").unwrap_or_else(|_| path("backend/data/uploads/raw")),
            thumb_dir: env::var("THUMB_DIR").unwrap_or_else(|_| path("backend/data/uploads/thumbs")),
            dist_dir: env::var("DIST_DIR").unwrap_or_else(|_| path("frontend/dist")),
            poll_interval_ms: env::var("JOB_POLL_MS")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(500),
            max_input_megapixels: env::var("MAX_INPUT_MEGAPIXELS")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(150),
            job_delay_ms: env::var("JOB_DELAY_MS")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(500),
        }
    }
}
