import { describe, expect, it } from "vitest";
import { classifyWorker, slugifyBranch } from "./registry";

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
