//! File logging with per-run timestamped filenames, size rotation and a hard
//! cap on the number of retained files.
//!
//! - every process start creates `logs/<service>-<YYYYMMDDTHHMMSSZ>.log`
//! - a file is rotated (`.1`, `.2`, …) once it exceeds `MAX_FILE_BYTES`
//! - only the newest `MAX_LOG_FILES` files are kept; cleanup runs at startup
//!   and after every rotation, so disk usage is bounded
//! - stdout logging is kept as a second layer for `podman logs`

use chrono::Utc;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Write};
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use tracing_subscriber::fmt::MakeWriter;

const MAX_FILE_BYTES: u64 = 10 * 1024 * 1024; // 10 MB per file
const MAX_LOG_FILES: usize = 24;

/// Resolve the log directory: LOG_DIR env, else <project>/backend/data/logs.
pub fn log_dir() -> PathBuf {
    if let Ok(dir) = std::env::var("LOG_DIR") {
        if !dir.is_empty() {
            return PathBuf::from(dir);
        }
    }
    Config::project_root().join("backend/data/logs")
}

use crate::config::Config;

struct RotatingLog {
    dir: PathBuf,
    prefix: String,
    stem: String, // "<service>-<timestamp>"
    file: File,
    size: u64,
}

impl RotatingLog {
    fn new(dir: PathBuf, service: &str) -> io::Result<Self> {
        fs::create_dir_all(&dir)?;
        let stamp = Utc::now().format("%Y%m%dT%H%M%SZ").to_string();
        let stem = format!("{}-{}", service, stamp);
        let path = dir.join(format!("{}.log", stem));
        let mut file = OpenOptions::new().create(true).append(true).open(&path)?;
        writeln!(file, "=== {} log started at {} ===", service, Utc::now().to_rfc3339())?;
        let size = file.metadata()?.len();
        let log = Self { dir, prefix: service.to_string(), stem, file, size };
        log.cleanup();
        Ok(log)
    }

    /// Rotate when the current file would exceed the size cap.
    fn rotate_if_needed(&mut self, incoming: usize) -> io::Result<()> {
        if self.size + incoming as u64 <= MAX_FILE_BYTES {
            return Ok(());
        }
        self.file.flush()?;
        // Find the first free `.N` slot so an existing rotation is never
        // overwritten (e.g. after a crash between rename and create).
        let mut n = 1;
        loop {
            let candidate = self.dir.join(format!("{}.{}.log", self.stem, n));
            if !candidate.exists() {
                fs::rename(self.dir.join(format!("{}.log", self.stem)), candidate)?;
                break;
            }
            n += 1;
        }
        self.file = OpenOptions::new().create(true).append(true)
            .open(self.dir.join(format!("{}.log", self.stem)))?;
        self.size = 0;
        self.cleanup();
        Ok(())
    }

    /// Keep only the newest files for this service across all runs.
    fn cleanup(&self) {
        let mut files: Vec<_> = match fs::read_dir(&self.dir) {
            Ok(rd) => rd.filter_map(Result::ok)
                .filter(|e| {
                    let name = e.file_name().to_string_lossy().into_owned();
                    name.starts_with(&format!("{}-", self.prefix)) && name.ends_with(".log")
                })
                .filter_map(|e| e.metadata().ok().map(|m| (m.modified().ok(), e.path())))
                .collect(),
            Err(_) => return,
        };
        files.sort_by(|a, b| b.0.cmp(&a.0)); // newest first
        for (_, path) in files.into_iter().skip(MAX_LOG_FILES) {
            let _ = fs::remove_file(path);
        }
    }

    fn write_bytes(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.rotate_if_needed(buf.len())?;
        let n = self.file.write(buf)?;
        self.size += n as u64;
        Ok(n)
    }
}

/// Install a global subscriber with two layers: stdout (for `podman logs`) and
/// the rotating file. `RUST_LOG` controls the level for both.
pub fn init(service: &str, default_filter: &str) {
    use tracing_subscriber::layer::SubscriberExt;
    use tracing_subscriber::util::SubscriberInitExt;
    use tracing_subscriber::{fmt, EnvFilter};

    let filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| default_filter.into());
    let registry = tracing_subscriber::registry().with(filter);

    match SharedWriter::new(service) {
        Ok(writer) => registry
            .with(fmt::layer().with_writer(std::io::stdout))
            .with(fmt::layer().with_writer(writer).with_ansi(false))
            .init(),
        Err(e) => {
            eprintln!("file logging unavailable ({}), stdout only", e);
            registry.with(fmt::layer()).init();
        }
    }
}

/// Cloneable writer shared between tracing layers/threads.
#[derive(Clone)]
pub struct SharedWriter(Arc<Mutex<RotatingLog>>);

impl SharedWriter {
    pub fn new(service: &str) -> io::Result<Self> {
        Ok(Self(Arc::new(Mutex::new(RotatingLog::new(log_dir(), service)?))))
    }
}

/// A guard writer returned per `make_writer()` call. Holding the mutex only for
/// the duration of one log record keeps writes atomic and rotation safe.
pub struct LogWriterGuard<'a>(MutexGuard<'a, RotatingLog>);

impl Write for LogWriterGuard<'_> {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> { self.0.write_bytes(buf) }
    fn flush(&mut self) -> io::Result<()> { self.0.file.flush() }
}

impl<'a> MakeWriter<'a> for SharedWriter {
    type Writer = LogWriterGuard<'a>;
    fn make_writer(&'a self) -> Self::Writer {
        // A poisoned mutex means a previous write panicked; the data is still
        // usable, so recover instead of bringing down logging entirely.
        LogWriterGuard(self.0.lock().unwrap_or_else(|e| e.into_inner()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filename_has_timestamp_and_cleanup_bounds_files() {
        let dir = std::env::temp_dir().join(format!("gallery-log-test-{}", Utc::now().timestamp_nanos_opt().unwrap_or(0)));
        let log = RotatingLog::new(dir.clone(), "test").unwrap();
        let name = log.file.metadata().and_then(|_| Ok(log.stem.clone())).unwrap();
        assert!(name.starts_with("test-") && name.len() > 10, "{}", name);
        // Create a pile of old files and verify cleanup trims them.
        for i in 0..30 {
            File::create(dir.join(format!("test-old-{}.log", i))).unwrap();
        }
        log.cleanup();
        let count = fs::read_dir(&dir).unwrap().filter(|e| {
            e.as_ref().unwrap().file_name().to_string_lossy().starts_with("test-")
        }).count();
        assert!(count <= MAX_LOG_FILES, "found {} files", count);
        fs::remove_dir_all(dir).ok();
    }
}
