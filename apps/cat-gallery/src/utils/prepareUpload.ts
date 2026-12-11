/**
 * iOS Photos gives us HEIC/HEIF files, which the Rust worker (image crate)
 * cannot decode. Safari can render them in an <img>, so we re-encode them to
 * JPEG here before uploading. Downscaling to the server's own 2048px ceiling
 * also keeps decode memory and upload size small.
 */

const HEIC_NAME = /\.(heic|heif)$/i;
const HEIC_MIME = /^image\/hei[cf]$/i;
const MAX_CANVAS_SIDE = 2048;
const JPEG_QUALITY = 0.92;

export function isHeic(file: File): boolean {
  return HEIC_NAME.test(file.name) || HEIC_MIME.test(file.type);
}

export async function prepareUpload(file: File): Promise<File> {
  if (!isHeic(file)) return file;

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longest) throw new Error("Cannot read this HEIC photo");
    const scale = Math.min(1, MAX_CANVAS_SIDE / longest);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable on this device");
    // Modern browsers honour EXIF orientation when drawing an <img>, so the
    // resulting JPEG is upright (the workaround older browsers needed).
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("HEIC conversion failed"))),
        "image/jpeg",
        JPEG_QUALITY,
      );
    });
    const name = file.name.replace(HEIC_NAME, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This device cannot open HEIC photos"));
    img.src = url;
  });
}
