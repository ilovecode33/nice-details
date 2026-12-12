#!/usr/bin/env node
/**
 * Seed a preview cat-gallery deployment with mock photos so the preview
 * Lighthouse audit measures the real /show rendering path (manifest ->
 * wall images -> decode) instead of an empty gallery shell, whose scores
 * are inflated by construction.
 *
 * Writes the same shape the admin upload path produces (see
 * worker/photos.ts): WebP variant objects under `v1/<id>/<hash16>.webp`
 * in the gallery bucket, and one catalog row per photo in D1
 * (INSERT OR IGNORE on source_hash, so re-runs on the same preview slug
 * are idempotent).
 *
 * Environment:
 *   PREVIEW_SLUG   (required) preview slug; bucket/db are `cat-gallery-<slug>`
 *   SEED_LOCAL=1   use cf local simulations instead of the remote account
 *   SEED_DRY_RUN=1 pass --dry-run to every cf command (remote validation)
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const slug = process.env.PREVIEW_SLUG;
if (!slug) {
  console.error("seed-lighthouse-mock: PREVIEW_SLUG is required");
  process.exit(2);
}
const bucket = `cat-gallery-${slug}`;
const local = process.env.SEED_LOCAL === "1";
const modeFlags = local ? ["--local"] : process.env.SEED_DRY_RUN === "1" ? ["--dry-run"] : [];
const fixturesDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "test-fixtures",
  "lighthouse-mock",
);
const VARIANTS = [
  ["thumb", 640, 427],
  ["wall", 1280, 853],
];

function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function cf(args) {
  const result = spawnSync("bunx", ["cf", ...args, ...modeFlags], {
    encoding: "utf8",
    env: process.env,
  });
  if (result.status !== 0) {
    throw new Error(
      `cf ${args.join(" ")} failed (${result.status}):\n${result.stdout}\n${result.stderr}`,
    );
  }
  return result.stdout ?? "";
}

function resolveDbId() {
  if (process.env.SEED_DRY_RUN === "1") return "00000000-0000-0000-0000-000000000000";
  for (let attempt = 0; attempt < 12; attempt++) {
    const out = spawnSync("bunx", ["cf", "d1", "list", ...modeFlags], {
      encoding: "utf8",
      env: process.env,
    });
    const text = out.stdout ?? "";
    const start = text.indexOf("[");
    if (start >= 0) {
      try {
        const databases = JSON.parse(text.slice(start));
        const found = databases.find((db) => db.name === bucket);
        if (found) return found.uuid ?? found.id;
      } catch {
        // fall through to retry
      }
    }
    if (attempt < 11) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);
  }
  throw new Error(`seed-lighthouse-mock: D1 database "${bucket}" not found`);
}

if (local) {
  // Local simulations do not auto-create buckets; best-effort create it.
  // (Local D1 databases come from the project config, not `cf d1 create` —
  // that command has no local equivalent.)
  spawnSync("bunx", ["cf", "r2", "buckets", "create", "--name", bucket, ...modeFlags], {
    encoding: "utf8",
    env: process.env,
  });
}

const statements = [];
for (let i = 0; i < 3; i++) {
  const sourceHash = sha256Hex(Buffer.from(`cat-lighthouse-mock-${i}`));
  const id = sourceHash.slice(0, 16);
  const variants = {};
  for (const [kind, width, height] of VARIANTS) {
    const file = join(fixturesDir, `photo-${i}-${kind}.webp`);
    const bytes = readFileSync(file);
    const hash = sha256Hex(bytes);
    const key = `v1/${id}/${hash.slice(0, 16)}.webp`;
    cf([
      "r2",
      "objects",
      "put",
      key,
      `--bucket-name=${bucket}`,
      `--file=${file}`,
      "--content-type=image/webp",
    ]);
    variants[kind] = { key, hash, width, height, bytes: bytes.length };
  }
  const variantsJson = JSON.stringify(variants).replaceAll("'", "''");
  statements.push(
    "INSERT OR IGNORE INTO photos " +
      "(id, source_hash, title, description, tags, taken_at, width, height, variants, original_key, created_at) " +
      `VALUES ('${id}', '${sourceHash}', 'Lighthouse mock ${i}', '', '[]', '2026-01-01T00:00:00', 2400, 1600, '${variantsJson}', NULL, '2026-01-01T00:00:00')`,
  );
}

const dbId = resolveDbId();
cf(["d1", "query", dbId, `--sql=${statements.join(";")}`]);
console.log(
  `seed-lighthouse-mock: seeded 3 mock photos into ${bucket} (db ${dbId})${local ? " [local]" : ""}`,
);
