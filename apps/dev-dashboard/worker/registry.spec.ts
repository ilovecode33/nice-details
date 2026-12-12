// @vitest-environment node
import { describe, expect, it } from "vitest";
import { classifyWorker, slugForResourceName, slugifyBranch } from "./registry";

describe("slugForResourceName", () => {
  it("maps production, shared preview, branch, and bucket names to group slugs", () => {
    expect(slugForResourceName("cat-gallery")).toBe("production");
    expect(slugForResourceName("cat-gallery-originals")).toBe("production");
    expect(slugForResourceName("cat-gallery-preview")).toBe("preview");
    expect(slugForResourceName("cat-gallery-feat-x")).toBe("feat-x");
    expect(slugForResourceName("cat-gallery-originals-feat-x")).toBe("feat-x");
    expect(slugForResourceName("auth-gatekeeper-fix-y")).toBe("fix-y");
    expect(slugForResourceName("unrelated-thing")).toBe("unrelated-thing");
  });
});

describe("slugifyBranch", () => {
  it("mirrors the preview workflows' slug algorithm", () => {
    expect(slugifyBranch("feat/cat-browse-view")).toBe("feat-cat-browse-view");
    expect(slugifyBranch("Fix/App_Version Badge")).toBe("fix-app-version-badge");
    expect(slugifyBranch("--weird--name--")).toBe("weird--name");
    expect(slugifyBranch("")).toBe("preview");
    expect(slugifyBranch("a".repeat(50))).toHaveLength(40);
  });
});

describe("classifyWorker", () => {
  it("classifies production, shared preview, and branch preview names", () => {
    expect(classifyWorker("cat-gallery")).toMatchObject({
      kind: "production",
      app: { id: "cat-gallery" },
    });
    expect(classifyWorker("cat-gallery-preview")).toMatchObject({
      kind: "shared-preview",
      app: { id: "cat-gallery" },
    });
    expect(classifyWorker("cat-gallery-feat-cat-browse-view")).toMatchObject({
      kind: "branch-preview",
      app: { id: "cat-gallery" },
      slug: "feat-cat-browse-view",
    });
    expect(classifyWorker("ilovecode33-okr-realtime-preview")).toMatchObject({
      kind: "shared-preview",
      app: { id: "okr-realtime" },
    });
    expect(classifyWorker("ilovecode33-blog-api-fix-something")).toMatchObject({
      kind: "branch-preview",
      app: { id: "blog-api" },
      slug: "fix-something",
    });
  });

  it("returns unknown for unregistered workers", () => {
    expect(classifyWorker("someone-elses-worker")).toEqual({ kind: "unknown" });
  });
});
