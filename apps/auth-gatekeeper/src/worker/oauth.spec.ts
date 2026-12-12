import { describe, expect, it } from "vitest";
import { isOAuthServerPath, pairedIssuerForResource, pairedResourceForIssuer } from "./oauth";
import { renderConsentPage } from "./oauthPage";

describe("issuer/resource pairing", () => {
  it("pairs the production domains", () => {
    expect(pairedResourceForIssuer("https://auth.ilovecode33.fyi")).toBe(
      "https://cat.ilovecode33.fyi/mcp",
    );
    expect(pairedIssuerForResource("https://cat.ilovecode33.fyi/mcp")).toBe(
      "https://auth.ilovecode33.fyi",
    );
  });

  it("swaps workers.dev sibling labels for preview deployments", () => {
    expect(pairedResourceForIssuer("https://auth-gatekeeper-feat-x.2y6ddt55g7.workers.dev")).toBe(
      "https://cat-gallery-feat-x.2y6ddt55g7.workers.dev/mcp",
    );
    expect(pairedIssuerForResource("https://cat-gallery-feat-x.2y6ddt55g7.workers.dev/mcp")).toBe(
      "https://auth-gatekeeper-feat-x.2y6ddt55g7.workers.dev",
    );
  });

  it("maps localhost dev ports (cat 3203 ↔ gatekeeper 3204)", () => {
    expect(pairedResourceForIssuer("http://localhost:3204")).toBe("http://localhost:3203/mcp");
    expect(pairedIssuerForResource("http://localhost:3203/mcp")).toBe("http://localhost:3204");
    // Loopback spelling canonicalizes (resource matching is string-strict).
    expect(pairedResourceForIssuer("http://127.0.0.1:3204")).toBe("http://localhost:3203/mcp");
    expect(pairedIssuerForResource("http://127.0.0.1:3203/mcp")).toBe("http://localhost:3204");
  });
});

describe("isOAuthServerPath", () => {
  it("claims library-owned paths only", () => {
    expect(isOAuthServerPath("/oauth/token")).toBe(true);
    expect(isOAuthServerPath("/oauth/register")).toBe(true);
    expect(isOAuthServerPath("/oauth/revoke")).toBe(true);
    expect(isOAuthServerPath("/.well-known/oauth-authorization-server")).toBe(true);
    expect(isOAuthServerPath("/authorize")).toBe(false); // application-owned
    expect(isOAuthServerPath("/login")).toBe(false);
    expect(isOAuthServerPath("/api/me")).toBe(false);
  });
});

describe("renderConsentPage", () => {
  it("escapes client-controlled strings and shows redirect host + loopback warning", () => {
    const html = renderConsentPage(
      {
        clientId: "client-1",
        clientName: `<script>alert("x")</script>`,
        redirectUri: "http://127.0.0.1:8911/callback",
        redirectHost: "127.0.0.1",
        redirectIsLoopback: true,
        scope: ["manage"],
      },
      "handle-123",
    );
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("127.0.0.1");
    expect(html).toContain("on your computer");
    expect(html).toContain('name="handle" value="handle-123"');
    expect(html).toContain('value="manage" checked');
  });

  it("falls back to the full scope catalogue when the client requested none", () => {
    const html = renderConsentPage(
      {
        clientId: "client-1",
        clientName: "Plain Client",
        redirectUri: "https://client.example/cb",
        redirectHost: "client.example",
        redirectIsLoopback: false,
        scope: [],
      },
      "handle-456",
    );
    expect(html).toContain('value="upload" checked');
    expect(html).toContain('value="offline_access" checked');
  });
});
