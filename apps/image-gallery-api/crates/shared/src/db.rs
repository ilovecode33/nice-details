use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::{Row, SqlitePool};
use std::str::FromStr;
use crate::GalleryImage;

pub type DbPool = SqlitePool;

/// Presentation configuration that survives container / process restarts.
/// Transient fields (shower/controller counts, updated_at) are intentionally
/// excluded — only the operator's actual settings are persisted.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct PersistedRoomState {
    pub params: crate::WallParams,
    pub seed: u64,
    pub playing: bool,
    pub speed: f64,
}

const ROOM_STATE_KEY: &str = "room_state";

/// Load the saved presentation config, if any.
pub async fn load_room_state(pool: &DbPool) -> Result<Option<PersistedRoomState>, sqlx::Error> {
    let row = sqlx::query("SELECT value FROM settings WHERE key = ?")
        .bind(ROOM_STATE_KEY)
        .fetch_optional(pool)
        .await?;
    Ok(match row {
        Some(r) => {
            let value: String = r.get("value");
            serde_json::from_str(&value).ok()
        }
        None => None,
    })
}

/// Save the presentation config into the (volume-mounted) settings table.
pub async fn save_room_state(pool: &DbPool, state: &PersistedRoomState) -> Result<(), sqlx::Error> {
    let value = serde_json::to_string(state).unwrap_or_default();
    sqlx::query(
        "INSERT INTO settings (key, value) VALUES (?, ?) \
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .bind(ROOM_STATE_KEY)
    .bind(value)
    .execute(pool)
    .await?;
    Ok(())
}

/// DB row for images (tags stored as JSON string).
struct ImageRow {
    id: String,
    src: String,
    title: String,
    description: String,
    tags: String,
    created_at: String,
    width: i32,
    height: i32,
    thumb_src: String,
    source_hash: String,
}

fn to_image(r: ImageRow) -> GalleryImage {
    GalleryImage {
        id: r.id,
        src: r.src,
        title: r.title,
        description: r.description,
        tags: serde_json::from_str(&r.tags).unwrap_or_default(),
        created_at: r.created_at,
        width: r.width,
        height: r.height,
        thumb_src: r.thumb_src,
        source_hash: r.source_hash,
    }
}

fn map_row(r: sqlx::sqlite::SqliteRow) -> ImageRow {
    ImageRow {
        id: r.get("id"),
        src: r.get("src"),
        title: r.get("title"),
        description: r.get("description"),
        tags: r.get("tags"),
        created_at: r.get("created_at"),
        width: r.get("width"),
        height: r.get("height"),
        thumb_src: r.get("thumb_src"),
        source_hash: r.get("source_hash"),
    }
}

pub async fn init_db(database_path: &str) -> Result<DbPool, sqlx::Error> {
    let options = SqliteConnectOptions::from_str(&format!("sqlite:{}", database_path))?
        .create_if_missing(true)
        .busy_timeout(std::time::Duration::from_secs(5));

    let pool = SqlitePoolOptions::new()
        .max_connections(10)
        .connect_with(options)
        .await?;

    // Apply versioned migrations. Base schema is immutable; all schema
    // changes live in migrations.rs and run once per database.
    let applied = crate::migrations::migrate(&pool).await?;
    if applied > 0 {
        tracing::info!("Applied {} database migration(s)", applied);
    }

    sqlx::query("INSERT OR IGNORE INTO settings (key, value) VALUES ('title', 'Aperture')")
        .execute(&pool).await?;
    sqlx::query("INSERT OR IGNORE INTO settings (key, value) VALUES ('subtitle', 'A quiet collection of light, texture, and place.')")
        .execute(&pool).await?;

    Ok(pool)
}

pub async fn list_images(pool: &DbPool) -> Result<Vec<GalleryImage>, sqlx::Error> {
    let rows = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images ORDER BY created_at DESC, rowid DESC",
    ).fetch_all(pool).await?;
    Ok(rows.into_iter().map(map_row).map(to_image).collect())
}

/// A random batch drawn from the whole pool. Used by the screensaver wall so
/// it can advance to fresh photos without having to hold the full gallery in
/// the display's memory. Played photos are eligible again by design.
pub async fn list_random_images(pool: &DbPool, limit: i64) -> Result<Vec<GalleryImage>, sqlx::Error> {
    let rows = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images ORDER BY RANDOM() LIMIT ?",
    ).bind(limit).fetch_all(pool).await?;
    Ok(rows.into_iter().map(map_row).map(to_image).collect())
}

pub async fn get_image(pool: &DbPool, id: &str) -> Result<Option<GalleryImage>, sqlx::Error> {
    let row = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images WHERE id = ?",
    ).bind(id).fetch_optional(pool).await?;
    Ok(row.map(map_row).map(to_image))
}

pub async fn get_image_by_src(pool: &DbPool, src: &str) -> Result<Option<GalleryImage>, sqlx::Error> {
    let row = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images WHERE src = ?",
    ).bind(src).fetch_optional(pool).await?;
    Ok(row.map(map_row).map(to_image))
}

/// Attach an original-bytes hash to an existing image. Used when a new upload
/// dedupes at the worker level against a legacy row that had no hash yet.
pub async fn set_image_source_hash(pool: &DbPool, id: &str, hash: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE images SET source_hash = ? WHERE id = ?")
        .bind(hash).bind(id).execute(pool).await?;
    Ok(())
}

/// Find an already-transcoded image by the hash of its original bytes.
/// Used at upload time to reuse an identical photo without re-transcoding.
pub async fn get_image_by_source_hash(pool: &DbPool, hash: &str) -> Result<Option<GalleryImage>, sqlx::Error> {
    let row = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images WHERE source_hash = ? LIMIT 1",
    ).bind(hash).fetch_optional(pool).await?;
    Ok(row.map(map_row).map(to_image))
}

pub async fn insert_image(pool: &DbPool, image: &GalleryImage) -> Result<(), sqlx::Error> {
    let tags = serde_json::to_string(&image.tags).unwrap_or_else(|_| "[]".into());
    sqlx::query("INSERT INTO images (id, src, title, description, tags, created_at, width, height, thumb_src, source_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(&image.id).bind(&image.src).bind(&image.title)
        .bind(&image.description).bind(tags).bind(&image.created_at)
        .bind(image.width).bind(image.height).bind(&image.thumb_src).bind(&image.source_hash)
        .execute(pool).await?;
    Ok(())
}

pub async fn update_image(
    pool: &DbPool, id: &str,
    title: Option<String>, description: Option<String>, tags: Option<Vec<String>>,
) -> Result<Option<GalleryImage>, sqlx::Error> {
    let current = match get_image(pool, id).await? { Some(i) => i, None => return Ok(None) };
    let new_tags = tags.map(|t| serde_json::to_string(&t).unwrap_or_else(|_| "[]".into())).unwrap_or_else(|| serde_json::to_string(&current.tags).unwrap_or_else(|_| "[]".into()));
    sqlx::query("UPDATE images SET title = ?, description = ?, tags = ? WHERE id = ?")
        .bind(title.unwrap_or(current.title))
        .bind(description.unwrap_or(current.description))
        .bind(new_tags)
        .bind(id).execute(pool).await?;
    get_image(pool, id).await
}

pub async fn delete_image(pool: &DbPool, id: &str) -> Result<Option<GalleryImage>, sqlx::Error> {
    let image = get_image(pool, id).await?;
    if image.is_some() {
        sqlx::query("DELETE FROM images WHERE id = ?").bind(id).execute(pool).await?;
    }
    Ok(image)
}

/// Images that predate dimension storage (width = 0).
pub async fn list_images_without_dimensions(pool: &DbPool) -> Result<Vec<GalleryImage>, sqlx::Error> {
    let rows = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images WHERE width = 0 OR height = 0",
    ).fetch_all(pool).await?;
    Ok(rows.into_iter().map(map_row).map(to_image).collect())
}

/// All images, so the worker can verify each console thumbnail file exists
/// and repair legacy rows whose `thumb_src` points at a missing file.
pub async fn list_all_images(pool: &DbPool) -> Result<Vec<GalleryImage>, sqlx::Error> {
    let rows = sqlx::query(
        "SELECT id, src, title, description, tags, created_at, width, height, thumb_src, source_hash FROM images",
    ).fetch_all(pool).await?;
    Ok(rows.into_iter().map(map_row).map(to_image).collect())
}

pub async fn set_image_thumb_src(pool: &DbPool, id: &str, thumb_src: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE images SET thumb_src = ? WHERE id = ?")
        .bind(thumb_src).bind(id).execute(pool).await?;
    Ok(())
}

pub async fn set_image_dimensions(pool: &DbPool, id: &str, width: i32, height: i32) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE images SET width = ?, height = ? WHERE id = ?")
        .bind(width).bind(height).bind(id).execute(pool).await?;
    Ok(())
}

pub async fn count_images_by_src(pool: &DbPool, src: &str) -> Result<i64, sqlx::Error> {
    let r: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM images WHERE src = ?")
        .bind(src).fetch_one(pool).await?;
    Ok(r.0)
}

pub async fn get_setting(pool: &DbPool, key: &str) -> Result<Option<String>, sqlx::Error> {
    let r: Option<(String,)> = sqlx::query_as("SELECT value FROM settings WHERE key = ?")
        .bind(key).fetch_optional(pool).await?;
    Ok(r.map(|x| x.0))
}

pub async fn set_setting(pool: &DbPool, key: &str, value: &str) -> Result<(), sqlx::Error> {
    sqlx::query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
        .bind(key).bind(value).execute(pool).await?;
    Ok(())
}
