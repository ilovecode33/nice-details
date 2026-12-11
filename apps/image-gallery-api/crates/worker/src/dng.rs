//! Minimal TIFF/DNG reader for the transcode worker.
//!
//! Adobe DNG and iPhone ProRAW files are TIFF containers. Besides the RAW
//! sensor data they always carry an embedded JPEG preview (IFD0 / SubIFDs /
//! IFD1). The display only needs ~2000px, so decoding that preview is both
//! faster and better-looking than a home-grown Bayer demosaic — and it needs
//! no native dependencies, which matters because the runtime image is
//! `scratch`-based with only static Rust binaries.
//!
//! This module only walks IFD headers; it never touches RAW pixel data.

const TAG_SUB_IFDS: u16 = 0x014A;
const TAG_JPEG_OFFSET: u16 = 0x0201;
const TAG_JPEG_LENGTH: u16 = 0x0202;

#[derive(Clone, Copy)]
enum Endian {
    Little,
    Big,
}

impl Endian {
    fn u16(self, b: &[u8], p: usize) -> Option<u16> {
        let s = b.get(p..p + 2)?;
        Some(match self {
            Endian::Little => u16::from_le_bytes([s[0], s[1]]),
            Endian::Big => u16::from_be_bytes([s[0], s[1]]),
        })
    }

    fn u32(self, b: &[u8], p: usize) -> Option<u32> {
        let s = b.get(p..p + 4)?;
        Some(match self {
            Endian::Little => u32::from_le_bytes([s[0], s[1], s[2], s[3]]),
            Endian::Big => u32::from_be_bytes([s[0], s[1], s[2], s[3]]),
        })
    }
}

/// Read an array of LONG values stored at `offset` (count `n`).
fn long_array(b: &[u8], e: Endian, offset: usize, n: usize) -> Option<Vec<u32>> {
    // Long values are 4 bytes; small arrays are stored inline in the entry.
    if n <= 2 {
        return (0..n).map(|i| e.u32(b, offset + i * 4)).collect();
    }
    (0..n).map(|i| e.u32(b, offset + i * 4)).collect()
}

/// Find the largest embedded JPEG preview in a TIFF-based DNG.
///
/// Returns a slice into `buf` (no allocation). Walks IFD0, its SubIFDs and the
/// chained IFDs (IFD1 thumbnails), with bounded depth to avoid malformed-file
/// loops. Requires both JPEGInterchangeFormat and its length tag, and verifies
/// SOI/EOI markers so we never hand a truncated blob to the decoder.
pub fn extract_jpeg_preview(buf: &[u8]) -> Option<&[u8]> {
    if buf.len() < 8 {
        return None;
    }
    let e = match &buf[0..2] {
        b"II" => Endian::Little,
        b"MM" => Endian::Big,
        _ => return None, // not TIFF (e.g. a JPEG mislabeled .dng) — caller decodes directly
    };
    if e.u16(buf, 2)? != 42 {
        return None;
    }
    let ifd0 = e.u32(buf, 4)? as usize;

    let mut queue = vec![ifd0];
    let mut seen = std::collections::HashSet::new();
    let mut best: Option<&[u8]> = None;
    let mut guard = 0usize;

    while let Some(off) = queue.pop() {
        guard += 1;
        if guard > 64 || !seen.insert(off) {
            continue;
        }
        let count = match e.u16(buf, off) {
            Some(c) => c as usize,
            None => continue,
        };
        // Bounds-check the whole IFD (entries + next-IFD pointer) up front.
        let table_end = off.checked_add(2)?.checked_add(count.checked_mul(12)?)?.checked_add(4)?;
        if table_end > buf.len() {
            continue;
        }

        let mut jpeg_offset: Option<usize> = None;
        let mut jpeg_length: Option<usize> = None;

        for i in 0..count {
            let entry = off + 2 + i * 12;
            let tag = match e.u16(buf, entry) {
                Some(t) => t,
                None => continue,
            };
            let typ = e.u16(buf, entry + 2).unwrap_or(0);
            let n = e.u32(buf, entry + 4).unwrap_or(0) as usize;
            let value = e.u32(buf, entry + 8).unwrap_or(0) as usize;

            match tag {
                TAG_JPEG_OFFSET if typ == 4 && n == 1 => jpeg_offset = Some(value),
                TAG_JPEG_LENGTH if typ == 4 && n == 1 => jpeg_length = Some(value),
                TAG_SUB_IFDS if typ == 4 => {
                    // <=2 LONGs are stored inline in the entry's value field;
                    // larger arrays live at the offset that field contains.
                    let addr = if n <= 2 { entry + 8 } else { value };
                    if let Some(offsets) = long_array(buf, e, addr, n) {
                        queue.extend(offsets.into_iter().map(|x| x as usize));
                    }
                }
                _ => {}
            }
        }

        if let (Some(o), Some(len)) = (jpeg_offset, jpeg_length) {
            if len >= 4 && o <= buf.len() && len <= buf.len() - o {
                let jpeg = &buf[o..o + len];
                let valid = jpeg[0] == 0xFF
                    && jpeg[1] == 0xD8
                    && jpeg[jpeg.len() - 2] == 0xFF
                    && jpeg[jpeg.len() - 1] == 0xD9;
                if valid && best.map_or(true, |b: &[u8]| jpeg.len() > b.len()) {
                    best = Some(jpeg);
                }
            }
        }

        let next = e.u32(buf, table_end - 4).unwrap_or(0) as usize;
        if next != 0 {
            queue.push(next);
        }
    }
    best
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Build a tiny TIFF with one JPEG preview IFD (little-endian).
    fn make_dng(jpeg: &[u8]) -> Vec<u8> {
        let ifd0 = 8usize;
        let mut b = Vec::new();
        b.extend_from_slice(b"II");
        b.extend_from_slice(&42u16.to_le_bytes());
        b.extend_from_slice(&(ifd0 as u32).to_le_bytes());
        // IFD0: 2 entries (JPEG offset, JPEG length), no next IFD.
        b.extend_from_slice(&2u16.to_le_bytes());
        let data_at = ifd0 + 2 + 2 * 12 + 4;
        b.extend_from_slice(&TAG_JPEG_OFFSET.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes()); // LONG
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&(data_at as u32).to_le_bytes());
        b.extend_from_slice(&TAG_JPEG_LENGTH.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes());
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&(jpeg.len() as u32).to_le_bytes());
        b.extend_from_slice(&0u32.to_le_bytes()); // next IFD
        b.extend_from_slice(jpeg);
        b
    }

    #[test]
    fn extracts_jpeg_preview() {
        // Minimal SOI..EOI marker sequence — enough for the header check.
        let jpeg = [0xFF, 0xD8, 0x00, 0x11, 0x22, 0xFF, 0xD9];
        let dng = make_dng(&jpeg);
        assert_eq!(extract_jpeg_preview(&dng), Some(jpeg.as_slice()));
    }

    #[test]
    fn extracts_from_inline_subifd() {
        // IFD0 with one inline SubIFD LONG pointing at a child IFD holding the
        // JPEG preview tags — exercises the n<=2 inline-value path.
        let jpeg: Vec<u8> = vec![0xFF, 0xD8, 0xAA, 0xBB, 0xFF, 0xD9];
        let ifd0 = 8usize;
        let child = ifd0 + 2 + 12 + 4; // one entry + next pointer
        let data_at = child + 2 + 2 * 12 + 4;
        let mut b = Vec::new();
        b.extend_from_slice(b"II");
        b.extend_from_slice(&42u16.to_le_bytes());
        b.extend_from_slice(&(ifd0 as u32).to_le_bytes());
        b.extend_from_slice(&1u16.to_le_bytes());
        b.extend_from_slice(&TAG_SUB_IFDS.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes());
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&(child as u32).to_le_bytes()); // inline offset
        b.extend_from_slice(&0u32.to_le_bytes());
        // child IFD
        b.extend_from_slice(&2u16.to_le_bytes());
        b.extend_from_slice(&TAG_JPEG_OFFSET.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes());
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&(data_at as u32).to_le_bytes());
        b.extend_from_slice(&TAG_JPEG_LENGTH.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes());
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&(jpeg.len() as u32).to_le_bytes());
        b.extend_from_slice(&0u32.to_le_bytes());
        b.extend_from_slice(&jpeg);
        assert_eq!(extract_jpeg_preview(&b), Some(jpeg.as_slice()));
    }

    #[test]
    fn rejects_non_tiff_and_truncated() {
        assert_eq!(extract_jpeg_preview(b"\xff\xd8\xff\xe0not tiff"), None);
        assert_eq!(extract_jpeg_preview(&[0x49, 0x49, 0x2A, 0x00]), None);
    }
}
