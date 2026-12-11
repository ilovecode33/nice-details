# @ilovecode33/auth-passkey

Unified passkey (WebAuthn) gatekeeper for Cloudflare Workers apps in this repo: one tested
implementation of registration/login ceremonies on top of `@simplewebauthn/server`, with challenges
and credentials persisted through a small store interface (a D1-backed store ships in
`createD1PasskeyStore`).

The gatekeeper deliberately does **not** own sessions or user accounts: callers pass the expected
user handle, RP ID, and origin per ceremony, and on a verified login they create their own session
(cat-gallery issues an HttpOnly cookie). Single-admin apps use one fixed handle; the handle is
stored on each credential record, so multi-user callers can map it to their own user table later.

## Required tables

The D1 store expects these tables (the consuming app owns the migration):

```sql
CREATE TABLE IF NOT EXISTS passkey_credentials (
  id TEXT PRIMARY KEY,               -- base64url credential ID
  user_handle TEXT NOT NULL,
  public_key TEXT NOT NULL,          -- base64url-encoded public key
  counter INTEGER NOT NULL DEFAULT 0,
  transports TEXT NOT NULL DEFAULT '[]',
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_used_at TEXT
);
CREATE TABLE IF NOT EXISTS auth_challenges (
  challenge TEXT PRIMARY KEY,
  purpose TEXT NOT NULL,             -- 'registration' | 'authentication'
  user_handle TEXT,
  expires_at TEXT NOT NULL
);
```

## Post-quantum notes

Hashing (SHA-256 over 256-bit random session/code tokens) keeps ~2^128
preimage resistance under Grover's algorithm and needs no change. The real
post-quantum exposure is signature forgery: passkey public keys are
Ed25519/ECDSA today, and a future cryptographically relevant quantum
computer running Shor's algorithm could forge them from the stored public
keys. An RP cannot change the algorithm an authenticator uses — it can
only choose acceptable algorithms at registration and stay crypto-agile:

- Registration offers, strongest first: ES384 (-35, ECDSA P-384, 192-bit
  classical security) where the authenticator supports it, then Ed25519
  (-8) and ES256 (-7) (128-bit; what mainstream platform passkeys use),
  then RS256 (-257) as a legacy fallback. Authenticators pick the first
  they support, so listing ES384 first is free on ES256-only devices.
- ML-DSA identifiers (-48/-49/-50) are intentionally not offered yet:
  Cloudflare Workers' `crypto.subtle` cannot verify ML-DSA today, so
  accepting them could create credentials their owners cannot log in with.
- Migration path when workerd supports ML-DSA verification: prepend the
  ML-DSA identifiers (ML-DSA-87, -50, first) to `supportedAlgorithmIDs` in
  `webauthnImpl.ts`, enroll a PQC passkey alongside each existing ECDSA one
  (credentials are per-algorithm; both can coexist), then revoke the ECDSA
  credentials. Existing ECDSA passkeys keep working throughout — and can
  be upgraded anytime today by revoking and re-enrolling to pick up the
  strongest algorithm the authenticator offers — no flag day.

## Usage sketch

```ts
const gatekeeper = createPasskeyGatekeeper({
  store: createD1PasskeyStore(env.DB),
  userHandle: "admin",
  rpId: new URL(req.url).hostname,
  rpName: "Cat Gallery Admin",
  origin: new URL(req.url).origin,
});
// login: options = await gatekeeper.authenticationOptions();
//        result  = await gatekeeper.verifyAuthentication(body); // -> { credentialId, label }
```
