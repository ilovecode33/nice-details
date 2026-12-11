/**
 * Shared types for the passkey gatekeeper. The gatekeeper speaks to a
 * storage interface (so any backend can host credentials/challenges) and to
 * a WebAuthn implementation interface (so ceremonies can be unit-tested with
 * a fake instead of a real authenticator).
 */

export type PasskeyPurpose = "registration" | "authentication";

export interface PasskeyCredentialRecord {
  /** Base64url credential ID — the primary key the browser returns on login. */
  id: string;
  userHandle: string;
  /** Base64url-encoded public key. */
  publicKey: string;
  counter: number;
  transports: string[];
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface AuthChallengeRecord {
  challenge: string;
  purpose: PasskeyPurpose;
  userHandle: string | null;
  /** ISO timestamp; challenges are single-use and rejected after expiry. */
  expiresAt: string;
}

export interface PasskeyStore {
  saveCredential(credential: PasskeyCredentialRecord): Promise<void>;
  findCredential(id: string): Promise<PasskeyCredentialRecord | null>;
  listCredentials(userHandle: string): Promise<PasskeyCredentialRecord[]>;
  deleteCredential(id: string, userHandle: string): Promise<void>;
  /** Persist the new signature counter (clone detection) and last-used time. */
  touchCredential(id: string, counter: number, lastUsedAt: string): Promise<void>;
  saveChallenge(challenge: AuthChallengeRecord): Promise<void>;
  /**
   * Atomically remove and return a challenge (single use). Returns null when
   * the challenge is unknown or was already consumed.
   */
  takeChallenge(challenge: string): Promise<AuthChallengeRecord | null>;
}

export type PasskeyErrorCode =
  | "challenge_invalid"
  | "challenge_expired"
  | "credential_not_found"
  | "credential_user_mismatch"
  | "verification_failed";

export class PasskeyError extends Error {
  readonly code: PasskeyErrorCode;
  constructor(code: PasskeyErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

/** Normalized WebAuthn operations — the default impl wraps @simplewebauthn/server. */
export interface WebAuthnImpl {
  generateRegistrationOptions(opts: {
    rpName: string;
    rpId: string;
    userName: string;
    userId: Uint8Array<ArrayBuffer>;
    userDisplayName: string;
    excludeCredentialIds: string[];
  }): Promise<Record<string, unknown> & { challenge: string }>;
  verifyRegistration(opts: {
    response: unknown;
    expectedChallenge: string;
    expectedOrigin: string;
    expectedRPID: string;
  }): Promise<
    | {
        verified: true;
        credentialId: string;
        publicKey: string;
        counter: number;
        transports: string[];
      }
    | { verified: false }
  >;
  generateAuthenticationOptions(opts: {
    rpId: string;
  }): Promise<Record<string, unknown> & { challenge: string }>;
  verifyAuthentication(opts: {
    response: unknown;
    expectedChallenge: string;
    expectedOrigin: string;
    expectedRPID: string;
    credential: { id: string; publicKey: string; counter: number; transports?: string[] };
  }): Promise<{ verified: boolean; newCounter?: number }>;
}
