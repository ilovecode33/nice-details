// @simplewebauthn/server uses tsyringe internally, which requires the
// reflect-metadata polyfill to be loaded before it initializes. Bundlers
// (notably the Cloudflare Vite plugin) may otherwise drop the side-effect
// import and the Worker fails startup validation (error 10021).
import "reflect-metadata";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import type { WebAuthnImpl } from "./types";

/**
 * Default WebAuthn operations backed by @simplewebauthn/server, which runs
 * on WebCrypto (`crypto.subtle`) and therefore natively in Cloudflare
 * Workers. Responses are the JSON shapes the browser's
 * `navigator.credentials` calls produce, passed through untouched.
 */
export const simpleWebAuthnImpl: WebAuthnImpl = {
  async generateRegistrationOptions(opts) {
    const options = await generateRegistrationOptions({
      rpName: opts.rpName,
      rpID: opts.rpId,
      userName: opts.userName,
      userID: opts.userId,
      userDisplayName: opts.userDisplayName,
      attestationType: "none",
      // Explicit algorithm preference, strongest first: ES384 (P-384,
      // 192-bit classical security) where the authenticator supports it,
      // then EdDSA/ES256 (128-bit, the mainstream platform passkeys), then
      // RS256 as a legacy fallback. The authenticator picks the first it
      // supports, so listing ES384 first costs nothing on devices that
      // only offer ES256/Ed25519. Post-quantum ML-DSA identifiers
      // (-48/-49/-50) are deliberately NOT offered yet: workerd's
      // crypto.subtle cannot verify ML-DSA today, so an authenticator
      // creating an ML-DSA passkey would produce a credential its owner
      // could never log in with. Add them (preferring ML-DSA-87, -50) once
      // the runtime supports verification. See README "Post-quantum notes".
      supportedAlgorithmIDs: [-35, -8, -7, -257],
      excludeCredentials: opts.excludeCredentialIds.map((id) => ({ id })),
      authenticatorSelection: {
        // Prefer the device's own platform authenticator (Touch ID / Face ID /
        // Windows Hello / screen lock) so registration saves straight to the
        // OS passkey store (iCloud Keychain / Passwords, Google Password
        // Manager) instead of offering cross-device QR or roaming USB keys.
        authenticatorAttachment: "platform",
        residentKey: "preferred",
        userVerification: "required",
      },
    });
    return options as unknown as Record<string, unknown> & { challenge: string };
  },

  async verifyRegistration(opts) {
    const result = await verifyRegistrationResponse({
      response: opts.response as Parameters<typeof verifyRegistrationResponse>[0]["response"],
      expectedChallenge: opts.expectedChallenge,
      expectedOrigin: opts.expectedOrigin,
      expectedRPID: opts.expectedRPID,
      requireUserVerification: true,
    });
    if (!result.verified) return { verified: false };
    const { credential } = result.registrationInfo;
    return {
      verified: true,
      credentialId: credential.id,
      publicKey: isoBase64URL.fromBuffer(credential.publicKey),
      counter: credential.counter,
      transports: [...(credential.transports ?? [])],
    };
  },

  async generateAuthenticationOptions(opts) {
    const options = await generateAuthenticationOptions({
      rpID: opts.rpId,
      userVerification: "required",
    });
    return options as unknown as Record<string, unknown> & { challenge: string };
  },

  async verifyAuthentication(opts) {
    const result = await verifyAuthenticationResponse({
      response: opts.response as Parameters<typeof verifyAuthenticationResponse>[0]["response"],
      expectedChallenge: opts.expectedChallenge,
      expectedOrigin: opts.expectedOrigin,
      expectedRPID: opts.expectedRPID,
      requireUserVerification: true,
      credential: {
        id: opts.credential.id,
        publicKey: isoBase64URL.toBuffer(opts.credential.publicKey),
        counter: opts.credential.counter,
        transports: opts.credential.transports as
          | Parameters<typeof verifyAuthenticationResponse>[0]["credential"]["transports"]
          | undefined,
      },
    });
    return { verified: result.verified, newCounter: result.authenticationInfo?.newCounter };
  },
};
