import { describe, expect, it, vi } from "vitest";
import { createPhoto } from "./photos";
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
            });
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
  const env = {
    DB: fakeDb(rows),
    GALLERY_BUCKET: gallery,
  } as unknown as Env;
  return { env, rows, gallery };
}

function multipartRequest(url: string, setup: (form: FormData) => void): Request {
  const form = new FormData();
  setup(form);
  return new Request(url, { method: "POST", body: form });
}

describe("createPhoto", () => {
  it("creates a photo from variants alone (web admin fast path)", async () => {
    const { env, gallery } = makeEnv();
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
