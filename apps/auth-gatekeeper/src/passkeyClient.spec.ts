import { describe, expect, it } from "vitest";
import { credentialToJson, fromBase64Url, toBase64Url } from "./passkeyClient";

describe("base64url helpers", () => {
  it("round-trips bytes without padding", () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255]);
    const encoded = toBase64Url(bytes);
    expect(encoded).not.toMatch(/[+/=]/);
    expect([...fromBase64Url(encoded)]).toEqual([...bytes]);
  });
});

describe("credentialToJson", () => {
  it("serializes assertion fields and transports", () => {
    const credential = {
      id: "cred-1",
      rawId: new Uint8Array([1, 2, 3]).buffer,
      type: "public-key",
      response: {
        clientDataJSON: new Uint8Array([9]).buffer,
        authenticatorData: new Uint8Array([10]).buffer,
        signature: new Uint8Array([11]).buffer,
      },
      getTransports: () => ["internal"],
    } as unknown as PublicKeyCredential;

    const json = credentialToJson(credential);
    expect(json.id).toBe("cred-1");
    const response = json.response as Record<string, string>;
    expect(response.clientDataJSON).toBe(toBase64Url(new Uint8Array([9])));
    expect(response.authenticatorData).toBe(toBase64Url(new Uint8Array([10])));
    expect(response.signature).toBe(toBase64Url(new Uint8Array([11])));
    expect(json.transports).toEqual(["internal"]);
  });
});
