use std::path::{Path, PathBuf};

/// Convert a stored src like `/uploads/abc.webp` to a filesystem path.
pub fn upload_path(src: &str, upload_dir: &str) -> Option<PathBuf> {
    let name = src.strip_prefix("/uploads/")?;
    if !is_safe_filename(name) {
        return None;
    }
    Some(Path::new(upload_dir).join(name))
}

pub fn is_safe_filename(name: &str) -> bool {
    !name.is_empty()
        && !name.starts_with('.')
        && !name.contains("..")
        && name
            .chars()
            .all(|c| c.is_alphanumeric() || c == '.' || c == '-' || c == '_' || c == '/')
}
