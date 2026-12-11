import { describe, expect, it } from "vitest";
import { callbackUrl, findApp, parseApps, parseAppsFromEnv, validateReturnTo } from "./registry";

describe("parseApps / findApp", () => {
  it("parses well-formed entries and ignores junk", () => {
    const apps = parseApps(
      JSON.stringify([
        {
          id: "cat-gallery",
          origin: "https://cat.example.com",
          secretEnv: "APP_SECRET_CAT_GALLERY",
        },
        { id: "broken" },
        "nope",
      ]),
    );
    expect(apps).toEqual([
      { id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "APP_SECRET_CAT_GALLERY" },
    ]);
    expect(findApp(apps, "cat-gallery")?.origin).toBe("https://cat.example.com");
    expect(findApp(apps, "missing")).toBeNull();
    expect(findApp(apps, null)).toBeNull();
    expect(parseApps(undefined)).toEqual([]);
    expect(parseApps("not json")).toEqual([]);
  });

  it("accepts an already-parsed array (wrangler --var JSON injection)", () => {
    const apps = parseApps([
      { id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "APP_SECRET_CAT_GALLERY" },
    ]);
    expect(apps).toEqual([
      { id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "APP_SECRET_CAT_GALLERY" },
    ]);
    expect(parseApps({ id: "cat-gallery" })).toEqual([]);
    expect(parseApps(42)).toEqual([]);
    // Quoted JSON string form (wrangler --var AUTH_APPS_JSON:"[...]" arrives
    // as a JSON string containing the registry JSON).
    expect(
      parseApps(
        '"[{\\"id\\":\\"cat-gallery\\",\\"origin\\":\\"https://cat.example.com\\",\\"secretEnv\\":\\"S\\"}]"',
      ),
    ).toEqual([{ id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "S" }]);
  });
});

describe("parseAppsFromEnv", () => {
  it("decodes the base64 form used by deploy-time --var injection", () => {
    const json = JSON.stringify([
      { id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "S" },
    ]);
    expect(parseAppsFromEnv({ AUTH_APPS_JSON_B64: btoa(json) })).toEqual([
      { id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "S" },
    ]);
    expect(parseAppsFromEnv({ AUTH_APPS_JSON_B64: "not-base64!!" })).toEqual([]);
    expect(parseAppsFromEnv({})).toEqual([]);
  });
});

describe("validateReturnTo", () => {
  it("accepts same-origin relative paths", () => {
    expect(validateReturnTo("/admin")).toBe("/admin");
    expect(validateReturnTo("/control/photos?x=1")).toBe("/control/photos?x=1");
  });

  it("rejects absolute, protocol-relative, and backslash targets (open-redirect guard)", () => {
    expect(validateReturnTo("https://evil.example/phish")).toBe("/");
    expect(validateReturnTo("//evil.example/phish")).toBe("/");
    expect(validateReturnTo("/\\evil.example")).toBe("/");
    expect(validateReturnTo(42)).toBe("/");
    expect(validateReturnTo(undefined)).toBe("/");
  });
});

describe("callbackUrl", () => {
  it("targets the app origin's fixed callback path with code + return_to", () => {
    const app = { id: "cat-gallery", origin: "https://cat.example.com", secretEnv: "S" };
    const url = new URL(callbackUrl(app, "code-123", "/admin"));
    expect(url.origin).toBe("https://cat.example.com");
    expect(url.pathname).toBe("/auth/callback");
    expect(url.searchParams.get("code")).toBe("code-123");
    expect(url.searchParams.get("return_to")).toBe("/admin");
  });
});
