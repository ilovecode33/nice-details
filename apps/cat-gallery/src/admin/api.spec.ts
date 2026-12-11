import { afterEach, describe, expect, it, vi } from "vitest";
import {
  attachAdminOriginal,
  createAdminPhoto,
  derivePortalUrlFromHostname,
  type AdminPhoto,
} from "./api";
import type { ProcessedImage } from "./processImage";

const FAKE_PHOTO: AdminPhoto = {
  id: "abc123",
  sourceHash: "a".repeat(64),
  title: "Cat",
  description: "",
  tags: [],
  takenAt: null,
  width: 640,
  height: 480,
  variants: {},
};

function stubFetchOk(payload: unknown) {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    status: 201,
    json: async () => payload,
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("photo upload requests", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("createAdminPhoto posts variants + metadata without the original", async () => {
    const fetchMock = stubFetchOk({ photo: FAKE_PHOTO });
    const processed = {
      sourceHash: FAKE_PHOTO.sourceHash,
      title: "Cat",
      description: "",
      tags: ["home"],
      takenAt: null,
      width: 640,
      height: 480,
      variants: [{ name: "thumb", blob: new Blob(["webp"], { type: "image/webp" }) }],
      original: new File(["raw"], "cat.jpg", { type: "image/jpeg" }),
    } as ProcessedImage;

    const photo = await createAdminPhoto(processed);

    expect(photo).toEqual(FAKE_PHOTO);
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/admin/photos");
    const form = init.body as FormData;
    expect(form.has("variant_thumb")).toBe(true);
    expect(form.has("original")).toBe(false);
    expect(form.get("sourceHash")).toBe(FAKE_PHOTO.sourceHash);
  });

  it("attachAdminOriginal posts only the original to the photo endpoint", async () => {
    const fetchMock = stubFetchOk({ ok: true });

    await attachAdminOriginal("abc123", new File(["raw"], "cat.jpg", { type: "image/jpeg" }));

    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/api/admin/photos/abc123/original");
    expect(init.method).toBe("POST");
    const form = init.body as FormData;
    expect(form.has("original")).toBe(true);
    expect(form.has("variant_thumb")).toBe(false);
  });
});

describe("derivePortalUrlFromHostname", () => {
  it("maps a production workers.dev gallery host to its sibling gatekeeper", () => {
    expect(derivePortalUrlFromHostname("cat-gallery.2y6ddt55g7.workers.dev")).toBe(
      "https://auth-gatekeeper.2y6ddt55g7.workers.dev",
    );
  });

  it("maps preview workers to their gatekeeper counterparts", () => {
    expect(derivePortalUrlFromHostname("cat-gallery-preview.2y6ddt55g7.workers.dev")).toBe(
      "https://auth-gatekeeper-preview.2y6ddt55g7.workers.dev",
    );
  });

  it("returns undefined for non-workers.dev hosts (explicit build env required)", () => {
    expect(derivePortalUrlFromHostname("gallery.example.com")).toBeUndefined();
    expect(derivePortalUrlFromHostname("localhost")).toBeUndefined();
    expect(derivePortalUrlFromHostname("127.0.0.1")).toBeUndefined();
  });

  it("returns undefined when the gallery worker label is absent", () => {
    expect(derivePortalUrlFromHostname("other-worker.2y6ddt55g7.workers.dev")).toBeUndefined();
    expect(derivePortalUrlFromHostname("workers.dev")).toBeUndefined();
  });
});
