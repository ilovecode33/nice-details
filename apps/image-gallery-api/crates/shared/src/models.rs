//! Protobuf-generated models (single source of truth: proto/gallery.proto).
//! The generated types carry serde with camelCase renaming, matching the TS side.

pub mod proto {
    include!(concat!(env!("OUT_DIR"), "/gallery.rs"));
}

pub use proto::{
    GalleryConfig, GalleryImage, ImageReadyEvent, JobInfo, JobList, RoomState,
    ShowerStatus, WallParams,
};

use sha2::{Digest, Sha256};

impl GalleryImage {
    pub fn new(
        src: String, title: String, description: String, tags: Vec<String>,
        width: i32, height: i32, thumb_src: String, source_hash: String,
    ) -> Self {
        Self {
            id: uuid::Uuid::new_v4().to_string(),
            src, title, description, tags, width, height, thumb_src, source_hash,
            created_at: chrono::Utc::now().to_rfc3339(),
        }
    }
}

/// Default wall parameters (schema defaults are all zero; these are the
/// tuned values used by the app).
pub fn default_wall_params() -> WallParams {
    WallParams {
        count: 4,
        margin_min: 2.6, margin_max: 3.2, gap: 8.0,
        safe_top: 3.5, safe_bottom: 96.0,
        max_frame_height: 84.0, min_frame_height: 32.0, vertical_jitter: 3.0,
        z_min: 8.0, z_max: 84.0, tilt_range: 0.6,
        rail_scale_min: 0.85, rail_scale_max: 1.4,
        sheen_min: 0.7, sheen_max: 1.2, grain_jitter_range: 6.0,
        shadow_x_base: 0.035, shadow_x_random: 0.02,
        shadow_y_base: 0.045, shadow_y_depth: 0.05, shadow_y_random: 0.02,
        shadow_blur_base: 0.16, shadow_blur_depth: 0.1, shadow_blur_random: 0.05,
        shadow_spread_base: 0.025, shadow_spread_random: 0.008,
        shadow_alpha_base: 0.14, shadow_alpha_random: 0.05,
        highlight_base: 0.09, highlight_random: 0.07,
    }
}

/// Stable content hash for an image src (used by tests / dedup checks).
pub fn src_hash(src: &str) -> String {
    hex::encode(Sha256::digest(src.as_bytes()))
}
