import { describe, expect, it } from "vitest";
import { simpleWebAuthnImpl } from "./webauthnImpl";

describe("simpleWebAuthnImpl registration options", () => {
  it("requests the platform authenticator so browsers save to the OS passkey store", async () => {
    const options = await simpleWebAuthnImpl.generateRegistrationOptions({
      rpName: "Test RP",
      rpId: "auth.example.com",
      userName: "admin",
      userId: new TextEncoder().encode("admin"),
      userDisplayName: "Admin",
      excludeCredentialIds: [],
    });

    expect(typeof options.challenge).toBe("string");
    const params = options.pubKeyCredParams as Array<{ alg: number }> | undefined;
    expect(params?.map((p) => p.alg)).toEqual([-35, -8, -7, -257]);
    const selection = options.authenticatorSelection as
      | { authenticatorAttachment?: string; userVerification?: string }
      | undefined;
    expect(selection?.authenticatorAttachment).toBe("platform");
    expect(selection?.userVerification).toBe("required");
  });
});
