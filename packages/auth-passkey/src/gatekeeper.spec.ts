import { describe, expect, it } from "vitest";
import { createPasskeyGatekeeper } from "./gatekeeper";
import {
  PasskeyError,
  type AuthChallengeRecord,
  type PasskeyCredentialRecord,
  type PasskeyStore,
  type WebAuthnImpl,
} from "./types";

class MemoryStore implements PasskeyStore {
  credentials = new Map<string, PasskeyCredentialRecord>();
  challenges = new Map<string, AuthChallengeRecord>();

  async saveCredential(c: PasskeyCredentialRecord) {
    this.credentials.set(c.id, c);
  }
  async findCredential(id: string) {
    return this.credentials.get(id) ?? null;
  }
  async listCredentials(userHandle: string) {
    return [...this.credentials.values()].filter((c) => c.userHandle === userHandle);
  }
  async deleteCredential(id: string, userHandle: string) {
    if (this.credentials.get(id)?.userHandle === userHandle) this.credentials.delete(id);
  }
  async touchCredential(id: string, counter: number, lastUsedAt: string) {
    const existing = this.credentials.get(id);
    if (existing) this.credentials.set(id, { ...existing, counter, lastUsedAt });
  }
  async saveChallenge(ch: AuthChallengeRecord) {
    this.challenges.set(ch.challenge, ch);
  }
  async takeChallenge(challenge: string) {
    const record = this.challenges.get(challenge) ?? null;
    this.challenges.delete(challenge);
    return record;
  }
}

function fakeWebAuthn(): WebAuthnImpl & { seen: { excludeIds: string[][] } } {
  let n = 0;
  const seen: { excludeIds: string[][] } = { excludeIds: [] };
  return {
    seen,
    async generateRegistrationOptions(opts) {
      seen.excludeIds.push(opts.excludeCredentialIds);
      return { challenge: `reg-${++n}` };
    },
    async verifyRegistration() {
      return {
        verified: true,
        credentialId: "cred-1",
        publicKey: "pub-1",
        counter: 0,
        transports: ["internal"],
      };
    },
    async generateAuthenticationOptions() {
      return { challenge: `auth-${++n}` };
    },
    async verifyAuthentication(opts) {
      const ok = (opts.response as { ok?: unknown })?.ok === true;
      return { verified: ok, newCounter: 7 };
    },
  };
}

function setup(now = () => Date.parse("2026-12-11T00:00:00Z")) {
  const store = new MemoryStore();
  const webauthn = fakeWebAuthn();
  const gatekeeper = createPasskeyGatekeeper({
    store,
    userHandle: "admin",
    rpId: "gallery.example.com",
    rpName: "Gallery Admin",
    origin: "https://gallery.example.com",
    now,
    webauthn,
  });
  return { store, webauthn, gatekeeper };
}

describe("registration ceremony", () => {
  it("stores the challenge and excludes already-registered credentials", async () => {
    const { store, webauthn, gatekeeper } = setup();
    await store.saveCredential({
      id: "existing",
      userHandle: "admin",
      publicKey: "pub",
      counter: 0,
      transports: [],
      label: "Old",
      createdAt: "2026-01-01T00:00:00Z",
      lastUsedAt: null,
    });

    const options = await gatekeeper.registrationOptions("My Mac");
    expect(options.challenge).toBe("reg-1");
    expect(webauthn.seen.excludeIds).toEqual([["existing"]]);
    expect(store.challenges.get("reg-1")).toMatchObject({
      purpose: "registration",
      userHandle: "admin",
    });
  });

  it("verifies, stores the credential (label trimmed with fallback), and consumes the challenge", async () => {
    const { store, gatekeeper } = setup();
    const options = await gatekeeper.registrationOptions("  ");

    const saved = await gatekeeper.verifyRegistration({}, options.challenge as string, "  ");
    expect(saved).toMatchObject({ id: "cred-1", label: "Passkey", counter: 0 });
    expect(store.challenges.has("reg-1")).toBe(false);

    await expect(gatekeeper.verifyRegistration({}, "reg-1", "again")).rejects.toMatchObject({
      code: "challenge_invalid",
    });
  });

  it("rejects an expired challenge before calling the authenticator verifier", async () => {
    let now = Date.parse("2026-12-11T00:00:00Z");
    const { gatekeeper } = setup(() => now);
    const options = await gatekeeper.registrationOptions("Mac");
    now += 6 * 60 * 1000; // past the 5-minute TTL

    await expect(
      gatekeeper.verifyRegistration({}, options.challenge as string, "Mac"),
    ).rejects.toBeInstanceOf(PasskeyError);
    await expect(
      gatekeeper.verifyRegistration({}, options.challenge as string, "Mac"),
    ).rejects.toMatchObject({ code: "challenge_invalid" });
  });
});

describe("authentication ceremony", () => {
  it("verifies against the stored credential and advances its counter", async () => {
    const { store, gatekeeper } = setup();
    await store.saveCredential({
      id: "cred-1",
      userHandle: "admin",
      publicKey: "pub-1",
      counter: 3,
      transports: ["internal"],
      label: "Mac",
      createdAt: "2026-01-01T00:00:00Z",
      lastUsedAt: null,
    });

    const options = await gatekeeper.authenticationOptions();
    const login = await gatekeeper.verifyAuthentication(
      { id: "cred-1", ok: true },
      options.challenge as string,
    );

    expect(login).toEqual({ credentialId: "cred-1", label: "Mac", userHandle: "admin" });
    expect(store.credentials.get("cred-1")).toMatchObject({
      counter: 7,
      lastUsedAt: "2026-12-11T00:00:00.000Z",
    });
  });

  it("rejects unknown credentials and failed assertions", async () => {
    const { store, gatekeeper } = setup();
    await store.saveCredential({
      id: "cred-1",
      userHandle: "admin",
      publicKey: "pub-1",
      counter: 0,
      transports: [],
      label: "Mac",
      createdAt: "2026-01-01T00:00:00Z",
      lastUsedAt: null,
    });
    const first = await gatekeeper.authenticationOptions();
    await expect(
      gatekeeper.verifyAuthentication({ id: "nope", ok: true }, first.challenge as string),
    ).rejects.toMatchObject({ code: "credential_not_found" });

    const second = await gatekeeper.authenticationOptions();
    await expect(
      gatekeeper.verifyAuthentication({ id: "cred-1", ok: false }, second.challenge as string),
    ).rejects.toMatchObject({ code: "verification_failed" });
  });
});
