#!/usr/bin/env bun
/**
 * Standalone local compressor for MCP photo uploads.
 *
 * The remote MCP endpoint (`POST /mcp`, tool `upload_photo`) performs no
 * image processing — it only enforces admission rules (see
 * `worker/mcpAdmission.ts`, imported here so both sides share one set of
 * constants). This CLI is the reference compressor that produces an
 * artifact passing those rules from a local original:
 *
 *   source admission (before substantive processing):
 *     ≤ 32 MiB file (checked via stat, file not yet read), ≤ 64 MP
 *     (checked from sharp metadata, pixels not yet decoded)
 *   artifact admission (after encoding):
 *     single WebP, width ≤ 2400px (never enlarged), ≤ 8.64 MP,
 *     ≤ 2 MiB decoded — quality steps 82 → 75 → 68 until it fits.
 *
 * Any other local compressor (PIL, ImageMagick, sips, …) works too, as
 * long as its output passes the same admission rules; the MCP endpoint
 * re-checks everything server-side.
 *
 * Usage:
 *   bun scripts/compress-upload.mjs <image> [--out payload.json]
 *       [--title T] [--description D] [--tags a,b] [--taken-at ISO]
 *     → without --out, the upload_photo arguments JSON goes to stdout
 *       (diagnostics always go to stderr).
 *
 *   bun scripts/compress-upload.mjs <dir> --out-dir <payloads-dir> [--tags a,b]
 *     → walks the dir recursively (HEIC/HEIF supported via sharp, macOS
 *       `sips` fallback), skips video companions, writes one
 *       `<name>.upload.json` per photo; optional `captions.json` sidecar
 *       (filename | sourceHash | id-prefix → {title,description,tags})
 *       mirrors the bulk upload script. Exit code is non-zero when any
 *       image failed admission/processing.
 *
 * Agent workflow: mint a temporary key once in /admin, run this CLI,
 * then pass the payload JSON as the arguments of the MCP `upload_photo`
 * tool against https://cat.ilovecode33.fyi/mcp.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { promisify } from "node:util";
import exifr from "exifreader";
import sharp from "sharp";
// Bun runs TypeScript directly; this import is the shared admission
// contract with the Worker MCP endpoint (single source of truth).
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_PIXELS,
  MAX_UPLOAD_WIDTH,
  payloadAdmissionError,
  sourceAdmissionError,
  uploadDimensionError,
} from "../worker/mcpAdmission.ts";

const execFileAsync = promisify(execFile);
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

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
const QUALITY_STEPS = [82, 75, 68];

function parseArgs(argv) {
  const args = {
    input: null,
    out: "",
    outDir: "",
    title: "",
    description: "",
    tags: "",
    takenAt: "",
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--out") args.out = argv[++i] ?? "";
    else if (arg === "--out-dir") args.outDir = argv[++i] ?? "";
    else if (arg === "--title") args.title = argv[++i] ?? "";
    else if (arg === "--description") args.description = argv[++i] ?? "";
    else if (arg === "--tags") args.tags = argv[++i] ?? "";
    else if (arg === "--taken-at") args.takenAt = argv[++i] ?? "";
    else if (arg === "--help" || arg === "-h") args.help = true;
    else if (!arg.startsWith("-") && !args.input) args.input = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
}

const USAGE = `Usage:
  bun scripts/compress-upload.mjs <image> [--out payload.json] [--title T] [--tags a,b]
  bun scripts/compress-upload.mjs <dir> --out-dir <payloads-dir> [--tags a,b]`;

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
  return basename(filename, extname(filename)).replace(/[_-]+/g, " ").trim();
}

function parseTags(raw) {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Bytes sharp can decode; mirrors scripts/upload-to-r2.mjs (sips fallback). */
async function decodeSource(path, buffer) {
  try {
    await sharp(buffer).resize({ width: 1 }).png().toBuffer();
    return buffer;
  } catch (error) {
    if (process.platform !== "darwin") throw error;
    const dir = await mkdtemp(join(tmpdir(), "cat-gallery-compress-"));
    try {
      const out = join(dir, "decoded.jpg");
      await execFileAsync("sips", ["-s", "format", "jpeg", path, "--out", out]);
      return await readFile(out);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}

/**
 * Compress one local file into an `upload_photo` arguments payload.
 * Throws an admission/processing Error with an actionable message;
 * callers decide whether that is fatal (single file) or per-file
 * (directory mode reports and continues).
 */
async function compressOne(path, meta, resolveCaption) {
  // 1) Byte admission via stat — the file has not been read yet.
  const { size } = await stat(path);
  const sizeError = sourceAdmissionError({ bytes: size, width: 1, height: 1 });
  if (sizeError) throw new Error(sizeError);

  // 2) Pixel admission from header metadata — pixels not decoded yet.
  const header = await sharp(path).metadata();
  if (!header.width || !header.height) throw new Error("could not read dimensions");
  const pixelError = sourceAdmissionError({
    bytes: size,
    width: header.width,
    height: header.height,
  });
  if (pixelError) throw new Error(pixelError);

  const buffer = await readFile(path);
  const sourceHash = sha256(buffer);
  const decoded = await decodeSource(path, buffer);
  const source = await sharp(decoded).rotate().metadata();
  if (!source.width || !source.height) throw new Error("could not read dimensions");

  // Target width: never enlarged, capped at the gallery maximum and at
  // whatever width keeps the artifact within the pixel cap.
  const pixels = source.width * source.height;
  const scale = Math.min(
    1,
    MAX_UPLOAD_WIDTH / source.width,
    pixels > 0 ? MAX_UPLOAD_PIXELS / pixels : 1,
  );
  const targetWidth = Math.max(1, Math.floor(source.width * scale));

  // 3) Encode, stepping quality down until the artifact fits the cap.
  let body = null;
  let artifactMeta = null;
  for (const quality of QUALITY_STEPS) {
    body = await sharp(decoded)
      .rotate()
      .resize({ width: targetWidth, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    if (body.length <= MAX_UPLOAD_BYTES) break;
    body = null;
  }
  if (!body) {
    throw new Error(
      `compressed WebP still exceeds the ${MAX_UPLOAD_BYTES / (1024 * 1024)} MiB admission ` +
        `limit at quality ${QUALITY_STEPS.at(-1)} — downscale the width locally and retry`,
    );
  }
  artifactMeta = await sharp(body).metadata();

  // 4) Final self-check against the exact MCP admission rules.
  const data = body.toString("base64");
  const payloadProblem =
    payloadAdmissionError({ name: "image", data, maxBytes: MAX_UPLOAD_BYTES }) ??
    (artifactMeta.width && artifactMeta.height
      ? uploadDimensionError({ width: artifactMeta.width, height: artifactMeta.height })
      : "compressed artifact has unreadable dimensions");
  if (payloadProblem) throw new Error(payloadProblem);

  const caption = resolveCaption?.(sourceHash, basename(path));
  return {
    sourceHash,
    title: meta.title || caption?.title || defaultTitle(path),
    description: meta.description || caption?.description || "",
    tags: caption?.tags ?? meta.tags ?? [],
    takenAt: meta.takenAt || exifTakenAt(buffer),
    width: source.width,
    height: source.height,
    data,
  };
}

async function collectImages(dirAbsolute, dirRelative = "") {
  const found = [];
  for (const entry of await readdir(dirAbsolute, { withFileTypes: true })) {
    const rel = dirRelative ? `${dirRelative}/${entry.name}` : entry.name;
    if (entry.isDirectory())
      found.push(...(await collectImages(join(dirAbsolute, entry.name), rel)));
    else found.push(rel);
  }
  return found;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.input) {
    console.error(USAGE);
    process.exit(args.help ? 0 : 1);
  }
  const inputStat = await stat(args.input).catch(() => null);
  if (!inputStat) throw new Error(`input not found: ${args.input}`);

  if (inputStat.isFile()) {
    const payload = await compressOne(args.input, {
      title: args.title,
      description: args.description,
      tags: parseTags(args.tags),
      takenAt: args.takenAt || null,
    });
    const json = `${JSON.stringify(payload)}\n`;
    if (args.out) {
      await writeFile(args.out, json);
      console.error(`${args.input} -> ${args.out} (${payload.width}x${payload.height} source)`);
    } else if (args.outDir) {
      await mkdir(args.outDir, { recursive: true });
      const outPath = join(args.outDir, `${basename(args.input, extname(args.input))}.upload.json`);
      await writeFile(outPath, json);
      console.error(`${args.input} -> ${outPath}`);
    } else {
      process.stdout.write(json);
    }
    return;
  }

  // Directory mode: one payload per image into --out-dir.
  if (!args.outDir) {
    throw new Error(`directory input requires --out-dir <payloads-dir>\n${USAGE}`);
  }
  let captions = {};
  try {
    captions = JSON.parse(await readFile(join(args.input, "captions.json"), "utf8"));
  } catch {
    // Optional sidecar, same semantics as the bulk upload script.
  }
  await mkdir(args.outDir, { recursive: true });
  const allFiles = (await collectImages(args.input)).sort();
  const imageFiles = allFiles.filter((name) => IMAGE_EXTENSIONS.has(extname(name).toLowerCase()));
  const failures = [];
  let written = 0;
  for (const filename of imageFiles) {
    const path = join(args.input, filename);
    try {
      const payload = await compressOne(
        path,
        {
          title: "",
          description: args.description,
          tags: parseTags(args.tags),
          takenAt: args.takenAt || null,
        },
        (sourceHash, name) =>
          captions[sourceHash] ?? captions[sourceHash.slice(0, 16)] ?? captions[name],
      );
      const outPath = join(args.outDir, `${basename(filename, extname(filename))}.upload.json`);
      await writeFile(outPath, `${JSON.stringify(payload)}\n`);
      written++;
      console.error(`${filename} -> ${basename(outPath)}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${filename}: ${message}`);
      console.error(`${filename}: skipped (${message})`);
    }
  }
  console.error(`Wrote ${written} upload payload(s) to ${args.outDir}; ${failures.length} failed.`);
  if (failures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
