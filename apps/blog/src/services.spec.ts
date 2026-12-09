import { describe, expect, test } from "vitest";
import { resolveServices } from "./services";

describe("resolveServices", () => {
  test("includes blog, ui-landing, and okr-web in production", () => {
    const services = resolveServices({ hostname: "blog.ilovecode33.fyi", prNumber: "" });
    expect(services.map((s) => ({ id: s.id, url: s.url }))).toEqual([
      { id: "blog", url: "/" },
      { id: "ui-landing", url: "https://ui-landing.ilovecode33.fyi" },
      { id: "okr-web", url: "https://okr.ilovecode33.fyi" },
    ]);
  });

  test("resolves PR preview URLs when hosted on a preview subdomain", () => {
    const services = resolveServices({
      hostname: "pr-42.ilovecode33-blog.pages.dev",
      prNumber: "",
    });
    expect(services.map((s) => ({ id: s.id, url: s.url }))).toEqual([
      { id: "blog", url: "/" },
      { id: "ui-landing", url: "https://pr-42.ilovecode33-ui.pages.dev" },
      { id: "okr-web", url: "https://pr-42.ilovecode33-okr-web.pages.dev" },
    ]);
  });

  test("includes all four apps on localhost", () => {
    const services = resolveServices({ hostname: "localhost", prNumber: "" });
    expect(services.map((s) => s.id)).toEqual(["blog", "ui-landing", "editor", "okr-web"]);
  });
});
