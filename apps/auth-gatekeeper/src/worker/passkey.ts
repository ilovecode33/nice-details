import { createD1PasskeyStore, createPasskeyGatekeeper } from "@ilovecode33/auth-passkey";
import { ADMIN_HANDLE, type Env } from "./env";

/**
 * The portal's passkey gatekeeper: one identity (ADMIN_HANDLE) whose
 * credentials live in this Worker's D1. RP ID/origin derive from the
 * request host, so credentials are bound to the portal origin itself —
 * client apps never see passkey material, only login codes.
 */
export function gatekeeperFor(request: Request, env: Env) {
  const url = new URL(request.url);
  return createPasskeyGatekeeper({
    store: createD1PasskeyStore(env.DB),
    userHandle: ADMIN_HANDLE,
    rpId: url.hostname,
    rpName: "ilovecode33 Auth",
    origin: url.origin,
  });
}
