#!/usr/bin/env bun
/**
 * Upload a folder of originals to Cloudflare R2 as a static gallery.
 *
 * Identity model (content addressing, two levels):
 *  - sourceHash: full SHA-256 of the original file bytes. Lineage and dedupe
 *    identity — the same original always maps to the same gallery entry.
 *  - target hash (per variant): full SHA-256 of the encoded WebP bytes. The
 *    object key is derived from it (`<source-id>/<target-hash-prefix>.webp`),
 *    so a name never lies: immutable caching is only sound when the URL is a
 *    function of the exact bytes served. If the encode settings change, the
 *    target hash changes, new objects are uploaded, and stale variants of
 *    that source are deleted from the bucket.
 *
 * For each image: read EXIF capture time (kept for sorting), strip all
 * metadata (sharp does not copy EXIF unless .withMetadata() is called),
 * apply orientation, then emit WebP variants (640 / 1280 / 2400). A
 * manifest.json is uploaded last; the Worker serves it at /api/gallery.json.
 * The manifest stores object keys plus the public base URL separately, so
 * moving to a new images domain only rewrites the manifest.
 *
 * Usage:
 *   bun scripts/upload-to-r2.mjs <photos-dir> [--prefix cat/] [--title 桂圓]
 *   bun scripts/upload-to-r2.mjs <photos-dir> --api <worker-url>   (ADMIN_TOKEN env)
 *   bun scripts/upload-to-r2.mjs <photos-dir> --dry-run [--out manifest.json]
 *
 * Modes:
 *  - Direct-to-R2 (default): uploads variants plus a manifest.json to the
 *    bucket; the Worker serves it as a legacy fallback.
 *  - --api <worker-url>: POSTs each photo (variants + original + metadata)
 *    to the Worker's /api/admin/photos. D1 becomes the catalog and the
 *    manifest is generated from it — no manifest.json is written, and
 *    --prefix/--title do not apply. This is the recommended path; the
 *    direct mode remains as a legacy fallback. --dry-run always wins and
 *    only writes a local manifest.
 *
 * <photos-dir> is walked recursively, so one Photos app export (HEIC stills
 * plus .mov Live Photo companions, which are counted and skipped) or a
 * folder tree mixing camera and phone exports works in a single run.
 *
 * Env (direct runs): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
 * R2_BUCKET, R2_PUBLIC_BASE_URL (public base URL of the bucket, no trailing
 * slash). Env (--api runs): ADMIN_TOKEN. Optional sidecar:
 * <photos-dir>/captions.json maps filenames (or full source hashes) to
 * { title?, description?, tags? }.
 *
 * Exit code is non-zero when any image failed to process (the manifest is
 * still published from the successes), so a skipped photo is never silent.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { promisify } from "node:util";
import { AwsClient } from "aws4fetch";
import exifr from "exifreader";
import sharp from "sharp";

const execFileAsync = promisify(execFile);

// .heic/.heif cover iPhone Photos exports; .mov/.mp4 are Live Photo / motion
// companions handled separately (the gallery shows the static key frame).
const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
  ".heic",
  ".heif",
]);
const VIDEO_EXTENSIONS = new Set([".mov", ".mp4"]);
const VARIANTS = [
  { name: "thumb", width: 640, quality: 75 },
  { name: "wall", width: 1280, quality: 82 },
  { name: "full", width: 2400, quality: 85 },
];

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

function parseArgs(argv) {
  const args = { dir: null, prefix: "", title: "", dryRun: false, out: "manifest.json", api: "" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--api") args.api = argv[++i] ?? "";
    else if (arg === "--prefix") args.prefix = argv[++i] ?? "";
    else if (arg === "--title") args.title = argv[++i] ?? "";
    else if (arg === "--out") args.out = argv[++i] ?? "manifest.json";
    else if (!arg.startsWith("-") && !args.dir) args.dir = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!args.dir) throw new Error("Usage: upload-to-r2.mjs <photos-dir> [--dry-run]");
  if (args.prefix && !args.prefix.endsWith("/")) args.prefix += "/";
  return args;
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var ${name} (see README).`);
  return value;
}

function exifTakenAt(buffer) {
  try {
    const description = exifr.load(buffer).DateTimeOriginal?.description;
    if (typeof description !== "string") return null;
    const match = description.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
    return match ? `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}` : null;
  } catch {
    return null;
  }
}

function defaultTitle(filename) {
  return basename(filename, basename(filename).slice(basename(filename).lastIndexOf(".")))
    .replace(/[_-]+/g, " ")
    .trim();
}

/**
 * Return bytes sharp can decode. The source hash always covers the original
 * file; this only swaps the working buffer when sharp cannot read the
 * format (e.g. HEIC builds without libheif), via macOS `sips` on darwin.
 */
async function decodeSource(path, buffer) {
  try {
    // Force a real pixel decode: some builds read HEIF metadata but ship
    // without an HEVC decoder, which only fails at encode time.
    await sharp(buffer).resize({ width: 1 }).png().toBuffer();
    return buffer;
  } catch (error) {
    if (process.platform !== "darwin") throw error;
    const dir = await mkdtemp(join(tmpdir(), "cat-gallery-"));
    try {
      const out = join(dir, "decoded.jpg");
      await execFileAsync("sips", ["-s", "format", "jpeg", path, "--out", out]);
      return await readFile(out);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}

async function processImage(path, relPath, captions, prefix) {
  const filename = basename(relPath);
  const buffer = await readFile(path);
  const sourceHash = sha256(buffer);
  const id = sourceHash.slice(0, 16);
  const caption = captions[sourceHash] ?? captions[id] ?? captions[filename];
  const decoded = await decodeSource(path, buffer);

  // rotate() bakes in EXIF orientation; no .withMetadata(), so the output
  // carries no EXIF/GPS at all.
  const meta = await sharp(decoded).rotate().metadata();
  if (!meta.width || !meta.height) throw new Error("could not read dimensions");

  const variants = {};
  const uploads = [];
  for (const variant of VARIANTS) {
    if (variant.name === "full" && meta.width <= 1280) continue;
    const body = await sharp(decoded)
      .rotate()
      .resize({ width: variant.width, withoutEnlargement: true })
      .webp({ quality: variant.quality })
      .toBuffer();
    const outMeta = await sharp(body).metadata();
    const hash = sha256(body);
    const key = `${prefix}${id}/${hash.slice(0, 16)}.webp`;
    variants[variant.name] = {
      key,
      hash,
      width: outMeta.width,
      height: outMeta.height,
      bytes: body.length,
    };
    uploads.push({ key, body, name: variant.name });
  }

  return {
    originalBuffer: buffer,
    entry: {
      id,
      sourceHash,
      title: caption?.title ?? defaultTitle(filename),
      description: caption?.description ?? "",
      tags: caption?.tags ?? [],
      takenAt: exifTakenAt(buffer),
      width: meta.width,
      height: meta.height,
      variants,
    },
    uploads,
    sourcePrefix: `${prefix}${id}/`,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const useApi = Boolean(args.api) && !args.dryRun;
  const apiBase = args.api.replace(/\/$/, "");
  if (useApi) requireEnv("ADMIN_TOKEN");
  const publicBase =
    args.dryRun || useApi ? "" : requireEnv("R2_PUBLIC_BASE_URL").replace(/\/$/, "");

  let client = null;
  let bucket = null;
  let accountId = null;
  if (!args.dryRun && !useApi) {
    bucket = requireEnv("R2_BUCKET");
    accountId = requireEnv("R2_ACCOUNT_ID");
    client = new AwsClient({
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
      region: "auto",
      service: "s3",
    });
  }
  const objectUrl = (key = "") => `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`;

  async function upload(key, body, cacheControl) {
    if (args.dryRun) return "dry-run";
    const head = await client.fetch(objectUrl(key), { method: "HEAD" });
    if (head.ok) return "exists";
    const response = await client.fetch(objectUrl(key), {
      method: "PUT",
      body,
      headers: { "cache-control": cacheControl },
    });
    if (!response.ok)
      throw new Error(`PUT ${key} failed: ${response.status} ${await response.text()}`);
    return "uploaded";
  }

  /** Delete variant objects of this source that the current encode no longer produces. */
  async function removeStaleVariants(sourcePrefix, expectedKeys) {
    if (args.dryRun) return;
    const listUrl = `${objectUrl("")}?list-type=2&prefix=${encodeURIComponent(sourcePrefix)}`;
    const response = await client.fetch(listUrl);
    if (!response.ok) throw new Error(`LIST ${sourcePrefix} failed: ${response.status}`);
    const xml = await response.text();
    const existing = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => m[1]);
    for (const key of existing) {
      if (expectedKeys.has(key)) continue;
      const deleted = await client.fetch(objectUrl(key), { method: "DELETE" });
      if (!deleted.ok) throw new Error(`DELETE ${key} failed: ${deleted.status}`);
      console.log(`removed stale variant ${key}`);
    }
  }

  /** POST one processed photo to the Worker admin API (D1 catalogs it). */
  async function uploadViaApi(entry, uploads, originalBuffer, filename) {
    const form = new FormData();
    form.set("sourceHash", entry.sourceHash);
    form.set("title", entry.title);
    form.set("description", entry.description);
    form.set("tags", JSON.stringify(entry.tags));
    form.set("takenAt", entry.takenAt ?? "");
    form.set("width", String(entry.width));
    form.set("height", String(entry.height));
    for (const { name, body } of uploads) {
      form.set(`variant_${name}`, new Blob([body], { type: "image/webp" }), `${name}.webp`);
    }
    form.set("original", new Blob([originalBuffer]), basename(filename));
    const response = await fetch(`${apiBase}/api/admin/photos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${requireEnv("ADMIN_TOKEN")}` },
      body: form,
    });
    if (!response.ok) {
      throw new Error(`POST /api/admin/photos failed: ${response.status} ${await response.text()}`);
    }
    const payload = await response.json().catch(() => null);
    return payload?.deduped ? "deduped" : "created";
  }

  let captions = {};
  try {
    captions = JSON.parse(await readFile(join(args.dir, "captions.json"), "utf8"));
  } catch {
    // Sidecar is optional.
  }

  // Recursive walk: a Photos app export (or several camera/phone folders
  // nested under one root) can be processed in a single run.
  async function collect(dirAbsolute, dirRelative = "") {
    const found = [];
    const entries = await readdir(dirAbsolute, { withFileTypes: true });
    for (const entry of entries) {
      const rel = dirRelative ? `${dirRelative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) found.push(...(await collect(join(dirAbsolute, entry.name), rel)));
      else found.push(rel);
    }
    return found;
  }

  const allFiles = (await collect(args.dir)).sort();
  const imageFiles = allFiles.filter((name) => IMAGE_EXTENSIONS.has(extname(name).toLowerCase()));
  const videoStems = new Set(
    allFiles
      .filter((name) => VIDEO_EXTENSIONS.has(extname(name).toLowerCase()))
      .map((name) => name.slice(0, -extname(name).length)),
  );
  const liveCompanions = imageFiles.filter((name) =>
    videoStems.has(name.slice(0, -extname(name).length)),
  );
  if (liveCompanions.length > 0) {
    console.log(
      `${liveCompanions.length} live/motion companion video(s) found; uploading the still frame only.`,
    );
  }

  const images = [];
  const failures = [];
  for (const filename of imageFiles) {
    try {
      const { entry, uploads, sourcePrefix, originalBuffer } = await processImage(
        join(args.dir, filename),
        filename,
        captions,
        args.prefix,
      );
      if (useApi) {
        const result = await uploadViaApi(entry, uploads, originalBuffer, filename);
        console.log(`${filename} -> ${entry.id}: ${result}`);
      } else {
        for (const { key, body } of uploads) {
          console.log(
            `${filename} -> ${key}: ${await upload(key, body, "public, max-age=31536000, immutable")}`,
          );
        }
        await removeStaleVariants(sourcePrefix, new Set(uploads.map(({ key }) => key)));
      }
      images.push(entry);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${filename}: ${message}`);
      console.error(`${filename}: skipped (${message})`);
    }
  }

  images.sort(
    (a, b) => (a.takenAt ?? "").localeCompare(b.takenAt ?? "") || a.id.localeCompare(b.id),
  );

  const manifest = {
    version: 2,
    title: args.title,
    subtitle: "",
    generatedAt: new Date().toISOString(),
    baseUrl: publicBase,
    images,
  };

  if (args.dryRun) {
    await writeFile(args.out, JSON.stringify(manifest, null, 2));
    console.log(`Dry run: ${images.length} images, manifest written to ${args.out}`);
  } else if (useApi) {
    console.log(
      `API mode: ${images.length} image(s) submitted — the Worker generates the manifest from D1.`,
    );
  } else {
    const result = await upload(
      "manifest.json",
      JSON.stringify(manifest),
      "public, max-age=60, stale-while-revalidate=86400",
    );
    console.log(`manifest.json: ${result} (${images.length} images)`);
  }

  if (failures.length > 0) {
    console.error(`\n${failures.length} image(s) failed to process:`);
    for (const failure of failures) console.error(`  ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
