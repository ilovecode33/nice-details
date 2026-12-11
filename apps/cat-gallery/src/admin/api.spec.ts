import { describe, expect, it } from "vitest";
import { derivePortalUrlFromHostname } from "./api";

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
