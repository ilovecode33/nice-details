import { describe, expect, it, vi } from "vitest";
import { attachOriginal, createPhoto } from "./photos";
import type { Env, PhotoRow } from "./types";

const HASH = "a".repeat(64);
const ID = HASH.slice(0, 16);

/** Minimal VP8X WebP fixture (same construction as webp.spec.ts). */
function webpBytes(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(40);
  const put = (text: string, offset: number) => {
    for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i);
  };
  put("RIFF", 0);
  put("WEBP", 8);
  put("VP8X", 12);
  const view = new DataView(bytes.buffer);
  view.setUint8(24, (width - 1) & 0xff);
  view.setUint8(25, ((width - 1) >> 8) & 0xff);
  view.setUint8(26, ((width - 1) >> 16) & 0xff);
  view.setUint8(27, (height - 1) & 0xff);
  view.setUint8(28, ((height - 1) >> 8) & 0xff);
  return bytes;
}

function fakeBucket() {
  const store = new Map<string, unknown>();
  return {
    store,
    put: vi.fn(async (key: string, value: unknown) => {
      store.set(key, value);
    }),
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),
  };
}

function seedRow(overrides: Partial<PhotoRow> = {}): PhotoRow {
  return {
    id: ID,
    source_hash: HASH,
    title: "Cat",
    description: "",
    tags: "[]",
    taken_at: null,
    width: 640,
    height: 480,
    variants: "{}",
    original_key: null,
    created_at: "2026-01-01T00:00:00.000Z",
    deleted_at: null,
    ...overrides,
  };
}

function fakeDb(rows: Map<string, PhotoRow>) {
  return {
    prepare(sql: string) {
      const stmt = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          stmt.args = args;
          return stmt;
        },
        async first() {
          if (sql.includes("source_hash = ?")) {
            return [...rows.values()].find((r) => r.source_hash === stmt.args[0]) ?? null;
          }
          return rows.get(String(stmt.args[0])) ?? null;
        },
        async run() {
          if (sql.startsWith("INSERT INTO photos")) {
            const [id, sourceHash, title, description, tags, takenAt, width, height, variants] =
              stmt.args as [
                string,
                string,
                string,
                string,
                string,
                string | null,
                number,
                number,
                string,
              ];
            rows.set(id, {
              ...seedRow(),
              id,
              source_hash: sourceHash,
              title,
              description,
              tags,
              taken_at: takenAt,
              width,
              height,
              variants,
              original_key: (stmt.args[9] as string | null) ?? null,
            });
          } else if (sql.startsWith("UPDATE photos SET original_key")) {
            const row = rows.get(String(stmt.args[1]));
            if (row) row.original_key = stmt.args[0] as string;
          }
          return { success: true };
        },
        async all() {
          return { results: [...rows.values()] };
        },
      };
      return stmt;
    },
  } as unknown as Env["DB"];
}

function makeEnv(rows = new Map<string, PhotoRow>()) {
  const gallery = fakeBucket();
  const originals = fakeBucket();
  const env = {
    DB: fakeDb(rows),
    GALLERY_BUCKET: gallery,
    ORIGINALS_BUCKET: originals,
  } as unknown as Env;
  return { env, rows, gallery, originals };
}

function multipartRequest(url: string, setup: (form: FormData) => void): Request {
  const form = new FormData();
  setup(form);
  return new Request(url, { method: "POST", body: form });
}

describe("createPhoto", () => {
  it("creates a photo from variants alone (web admin fast path)", async () => {
    const { env, rows, gallery } = makeEnv();
    const res = await createPhoto(
      multipartRequest("https://cat.example.com/api/admin/photos", (form) => {
        form.set("sourceHash", HASH);
        form.set("title", "Cat");
        form.set("width", "640");
        form.set("height", "480");
        form.set(
          "variant_thumb",
          new File([webpBytes(640, 480)], "thumb.webp", { type: "image/webp" }),
        );
      }),
      env,
    );

    expect(res.status).toBe(201);
    const body = (await res.json()) as { photo: { id: string; variants: Record<string, unknown> } };
    expect(body.photo.id).toBe(ID);
    expect(Object.keys(body.photo.variants)).toEqual(["thumb"]);
    expect(gallery.store.size).toBe(1);
    expect(rows.get(ID)?.original_key).toBeNull();
  });

  it("still accepts an original in the same request (bulk script flow)", async () => {
    const { env, rows, originals } = makeEnv();
    const res = await createPhoto(
      multipartRequest("https://cat.example.com/api/admin/photos", (form) => {
        form.set("sourceHash", HASH);
        form.set("variant_wall", new File([webpBytes(640, 480)], "wall.webp"));
        form.set("original", new File(["raw-bytes"], "cat.jpg", { type: "image/jpeg" }));
      }),
      env,
    );

    expect(res.status).toBe(201);
    expect(originals.store.has(`blobs/${HASH}`)).toBe(true);
    expect(rows.get(ID)?.original_key).toBe(`blobs/${HASH}`);
  });

  it("rejects a non-WebP variant before storing anything", async () => {
    const { env, gallery } = makeEnv();
    const res = await createPhoto(
      multipartRequest("https://cat.example.com/api/admin/photos", (form) => {
        form.set("sourceHash", HASH);
        form.set("variant_thumb", new File(["not-a-webp"], "thumb.webp", { type: "image/webp" }));
        form.set("variant_wall", new File([webpBytes(640, 480)], "wall.webp"));
      }),
      env,
    );

    expect(res.status).toBe(400);
    expect(gallery.put).not.toHaveBeenCalled();
    expect(gallery.store.size).toBe(0);
  });
});

describe("attachOriginal", () => {
  it("stores the original and records its key on the existing photo", async () => {
    const rows = new Map([[ID, seedRow()]]);
    const { env, originals } = makeEnv(rows);

    const res = await attachOriginal(
      multipartRequest(`https://cat.example.com/api/admin/photos/${ID}/original`, (form) => {
        form.set("original", new File(["raw-bytes"], "cat.jpg", { type: "image/jpeg" }));
      }),
      env,
      ID,
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
    expect(originals.store.has(`blobs/${HASH}`)).toBe(true);
    expect(rows.get(ID)?.original_key).toBe(`blobs/${HASH}`);
  });

  it("404s for an unknown photo id", async () => {
    const { env, originals } = makeEnv();
    const res = await attachOriginal(
      multipartRequest("https://cat.example.com/api/admin/photos/missing/original", (form) => {
        form.set("original", new File(["raw-bytes"], "cat.jpg"));
      }),
      env,
      "missing",
    );

    expect(res.status).toBe(404);
    expect(originals.store.size).toBe(0);
  });

  it("400s when the multipart body has no original file", async () => {
    const rows = new Map([[ID, seedRow()]]);
    const { env, originals } = makeEnv(rows);
    const res = await attachOriginal(
      multipartRequest(`https://cat.example.com/api/admin/photos/${ID}/original`, () => {}),
      env,
      ID,
    );

    expect(res.status).toBe(400);
    expect(originals.store.size).toBe(0);
    expect(rows.get(ID)?.original_key).toBeNull();
  });

  it("503s when no originals bucket is configured", async () => {
    const rows = new Map([[ID, seedRow()]]);
    const { env } = makeEnv(rows);
    delete (env as { ORIGINALS_BUCKET?: unknown }).ORIGINALS_BUCKET;

    const res = await attachOriginal(
      multipartRequest(`https://cat.example.com/api/admin/photos/${ID}/original`, (form) => {
        form.set("original", new File(["raw-bytes"], "cat.jpg"));
      }),
      env,
      ID,
    );

    expect(res.status).toBe(503);
  });
});
