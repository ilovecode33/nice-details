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
