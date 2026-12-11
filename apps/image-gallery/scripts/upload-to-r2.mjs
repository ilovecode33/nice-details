#!/usr/bin/env bun
/**
 * Upload a folder of originals to Cloudflare R2 as a static gallery.
 *
 * For each image: read EXIF capture time (kept for sorting), strip all
 * metadata (sharp does not copy EXIF unless .withMetadata() is called),
 * apply orientation, then emit WebP variants (640 / 1280 / 2400) plus a
 * tiny blur placeholder. Objects are content-hash named, so re-runs skip
 * anything already present. A manifest.json is uploaded last; the Worker
 * serves it at /api/gallery.json.
 *
 * Usage:
 *   bun scripts/upload-to-r2.mjs <photos-dir> [--prefix cat/] [--title 桂圓]
 *   bun scripts/upload-to-r2.mjs <photos-dir> --dry-run [--out manifest.json]
 *
 * Env (real runs): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
 * R2_BUCKET, R2_PUBLIC_BASE_URL (public base URL of the bucket, no trailing
 * slash). Optional sidecar: <photos-dir>/captions.json maps filenames to
 * { title?, description?, tags? }.
 */
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { AwsClient } from "aws4fetch";
import exifr from "exifreader";
import sharp from "sharp";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const VARIANTS = [
  { name: "thumb", width: 640, quality: 75 },
  { name: "wall", width: 1280, quality: 82 },
  { name: "full", width: 2400, quality: 85 },
];

function parseArgs(argv) {
  const args = { dir: null, prefix: "", title: "", dryRun: false, out: "manifest.json" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") args.dryRun = true;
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

async function processImage(path, filename, caption, prefix, publicBase) {
  const buffer = await readFile(path);
  const id = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
  const takenAt = exifTakenAt(buffer);

  // rotate() bakes in EXIF orientation; no .withMetadata(), so the output
  // carries no EXIF/GPS at all.
  const meta = await sharp(buffer).rotate().metadata();
  if (!meta.width || !meta.height) throw new Error("could not read dimensions");

  const variants = {};
  const uploads = [];
  for (const variant of VARIANTS) {
    if (variant.name === "full" && meta.width <= 1280) continue;
    const body = await sharp(buffer)
      .rotate()
      .resize({ width: variant.width, withoutEnlargement: true })
      .webp({ quality: variant.quality })
      .toBuffer();
    const key = `${prefix}${id}-${variant.width}.webp`;
    variants[variant.name] = publicBase ? `${publicBase}/${key}` : key;
    uploads.push({ key, body });
  }

  const placeholderBuffer = await sharp(buffer)
    .rotate()
    .resize({ width: 24, withoutEnlargement: true })
    .jpeg({ quality: 50 })
    .toBuffer();

  return {
    entry: {
      id,
      title: caption?.title ?? defaultTitle(filename),
      description: caption?.description ?? "",
      tags: caption?.tags ?? [],
      takenAt,
      width: meta.width,
      height: meta.height,
      variants,
      placeholder: `data:image/jpeg;base64,${placeholderBuffer.toString("base64")}`,
    },
    uploads,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const publicBase = args.dryRun ? null : requireEnv("R2_PUBLIC_BASE_URL").replace(/\/$/, "");

  let client = null;
  let bucket = null;
  if (!args.dryRun) {
    bucket = requireEnv("R2_BUCKET");
    const accountId = requireEnv("R2_ACCOUNT_ID");
    client = new AwsClient({
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
      region: "auto",
      service: "s3",
    });
    client.accountId = accountId;
  }
  const objectUrl = (key) =>
    `https://${client.accountId}.r2.cloudflarestorage.com/${bucket}/${key}`;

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

  let captions = {};
  try {
    captions = JSON.parse(await readFile(join(args.dir, "captions.json"), "utf8"));
  } catch {
    // Sidecar is optional.
  }

  const filenames = (await readdir(args.dir))
    .filter((name) => IMAGE_EXTENSIONS.has(name.slice(name.lastIndexOf(".")).toLowerCase()))
    .sort();

  const images = [];
  for (const filename of filenames) {
    try {
      const { entry, uploads } = await processImage(
        join(args.dir, filename),
        filename,
        captions[filename],
        args.prefix,
        publicBase,
      );
      for (const { key, body } of uploads) {
        console.log(
          `${filename} -> ${key}: ${await upload(key, body, "public, max-age=31536000, immutable")}`,
        );
      }
      images.push(entry);
    } catch (error) {
      console.error(
        `${filename}: skipped (${error instanceof Error ? error.message : String(error)})`,
      );
    }
  }

  images.sort(
    (a, b) => (a.takenAt ?? "").localeCompare(b.takenAt ?? "") || a.id.localeCompare(b.id),
  );

  const manifest = {
    version: 1,
    title: args.title,
    subtitle: "",
    generatedAt: new Date().toISOString(),
    images,
  };

  if (args.dryRun) {
    await writeFile(args.out, JSON.stringify(manifest, null, 2));
    console.log(`Dry run: ${images.length} images, manifest written to ${args.out}`);
    return;
  }

  const result = await upload(
    "manifest.json",
    JSON.stringify(manifest),
    "public, max-age=60, stale-while-revalidate=86400",
  );
  console.log(`manifest.json: ${result} (${images.length} images)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
