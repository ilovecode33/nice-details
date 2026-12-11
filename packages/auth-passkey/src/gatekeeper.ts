import {
  PasskeyError,
  type PasskeyCredentialRecord,
  type PasskeyStore,
  type WebAuthnImpl,
} from "./types";
import { simpleWebAuthnImpl } from "./webauthnImpl";

export interface GatekeeperConfig {
  store: PasskeyStore;
  /** The one user this gatekeeper admits (single-admin apps use a fixed handle). */
  userHandle: string;
  /** Relying-party ID: the hostname the browser origin must match. */
  rpId: string;
  rpName: string;
  /** Expected ceremony origin, e.g. `https://cat-gallery.example.workers.dev`. */
  origin: string;
  /** Challenge lifetime. Defaults to 5 minutes. */
  challengeTtlMs?: number;
  /** Injectable clock for tests. */
  now?: () => number;
  /** Injectable WebAuthn implementation (tests substitute a fake). */
  webauthn?: WebAuthnImpl;
}

export interface VerifiedLogin {
  credentialId: string;
  label: string;
  userHandle: string;
}

const DEFAULT_CHALLENGE_TTL_MS = 5 * 60 * 1000;

/**
 * The unified passkey gatekeeper: owns the ceremony state machine —
 * issue a single-use expiring challenge, hand options to the browser,
 * then verify the returned assertion/attestation against the stored
 * credential — while leaving sessions and account models to the caller.
 *
 * Every verify consumes its challenge first, so a captured response can
 * never be replayed, and user verification (biometric/PIN) is required
 * for both registration and login.
 */
export function createPasskeyGatekeeper(config: GatekeeperConfig) {
  const webauthn = config.webauthn ?? simpleWebAuthnImpl;
  const ttl = config.challengeTtlMs ?? DEFAULT_CHALLENGE_TTL_MS;
  const now = config.now ?? Date.now;
  const encoder = new TextEncoder();

  async function issueChallenge(
    purpose: "registration" | "authentication",
    userHandle: string | null,
    options: Record<string, unknown> & { challenge: string },
  ): Promise<void> {
    await config.store.saveChallenge({
      challenge: options.challenge,
      purpose,
      userHandle,
      expiresAt: new Date(now() + ttl).toISOString(),
    });
  }

  async function takeChallenge(challenge: string, purpose: "registration" | "authentication") {
    const record = await config.store.takeChallenge(challenge);
    if (!record || record.purpose !== purpose) {
      throw new PasskeyError("challenge_invalid", "Unknown or already-used challenge");
    }
    if (Date.parse(record.expiresAt) <= now()) {
      throw new PasskeyError("challenge_expired", "Challenge has expired");
    }
    return record;
  }

  return {
    /** Options for `navigator.credentials.create()`; requires an authenticated session upstream. */
    async registrationOptions(displayName: string): Promise<Record<string, unknown>> {
      const existing = await config.store.listCredentials(config.userHandle);
      const options = await webauthn.generateRegistrationOptions({
        rpName: config.rpName,
        rpId: config.rpId,
        userName: config.userHandle,
        userId: encoder.encode(config.userHandle),
        userDisplayName: displayName || config.userHandle,
        excludeCredentialIds: existing.map((c) => c.id),
      });
      await issueChallenge("registration", config.userHandle, options);
      return options;
    },

    /** Verify a registration response and store the credential. Returns the saved record. */
    async verifyRegistration(
      response: unknown,
      challenge: string,
      label: string,
    ): Promise<PasskeyCredentialRecord> {
      const record = await takeChallenge(challenge, "registration");
      if (record.userHandle !== config.userHandle) {
        throw new PasskeyError("credential_user_mismatch", "Challenge was issued to another user");
      }
      const result = await webauthn.verifyRegistration({
        response,
        expectedChallenge: challenge,
        expectedOrigin: config.origin,
        expectedRPID: config.rpId,
      });
      if (!result.verified) {
        throw new PasskeyError("verification_failed", "Registration verification failed");
      }
      const credential: PasskeyCredentialRecord = {
        id: result.credentialId,
        userHandle: config.userHandle,
        publicKey: result.publicKey,
        counter: result.counter,
        transports: result.transports,
        label: label.trim() || "Passkey",
        createdAt: new Date(now()).toISOString(),
        lastUsedAt: null,
      };
      await config.store.saveCredential(credential);
      return credential;
    },

    /** Options for usernameless `navigator.credentials.get()` (discoverable credentials). */
    async authenticationOptions(): Promise<Record<string, unknown>> {
      const options = await webauthn.generateAuthenticationOptions({ rpId: config.rpId });
      await issueChallenge("authentication", null, options);
      return options;
    },

    /** Verify a login assertion; on success the caller creates its session. */
    async verifyAuthentication(response: unknown, challenge: string): Promise<VerifiedLogin> {
      await takeChallenge(challenge, "authentication");
      const credentialId = (response as { id?: unknown } | null)?.id;
      if (typeof credentialId !== "string") {
        throw new PasskeyError("credential_not_found", "Response carries no credential ID");
      }
      const stored = await config.store.findCredential(credentialId);
      if (!stored || stored.userHandle !== config.userHandle) {
        throw new PasskeyError("credential_not_found", "Unknown credential");
      }
      const result = await webauthn.verifyAuthentication({
        response,
        expectedChallenge: challenge,
        expectedOrigin: config.origin,
        expectedRPID: config.rpId,
        credential: {
          id: stored.id,
          publicKey: stored.publicKey,
          counter: stored.counter,
          transports: stored.transports,
        },
      });
      if (!result.verified) {
        throw new PasskeyError("verification_failed", "Authentication verification failed");
      }
      await config.store.touchCredential(
        stored.id,
        result.newCounter ?? stored.counter,
        new Date(now()).toISOString(),
      );
      return { credentialId: stored.id, label: stored.label, userHandle: stored.userHandle };
    },

    listCredentials(): Promise<PasskeyCredentialRecord[]> {
      return config.store.listCredentials(config.userHandle);
    },

    revokeCredential(id: string): Promise<void> {
      return config.store.deleteCredential(id, config.userHandle);
    },
  };
}

export type PasskeyGatekeeper = ReturnType<typeof createPasskeyGatekeeper>;
