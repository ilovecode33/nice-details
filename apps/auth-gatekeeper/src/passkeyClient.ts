import { passkeyLoginOptions, passkeyLoginVerify, registerOptions, registerVerify } from "./api";

/**
 * Browser passkey ceremonies (WebAuthn). Hand-rolled JSON conversion keeps
 * this portal dependency-light; the server side lives in
 * @ilovecode33/auth-passkey.
 */

export function toBase64Url(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const base64 = input.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function isPasskeySupported(): boolean {
  return (
    typeof window !== "undefined" && "PublicKeyCredential" in window && !!navigator.credentials?.get
  );
}

/** Serialize a WebAuthn credential into the JSON shape the Worker expects. */
export function credentialToJson(credential: PublicKeyCredential): Record<string, unknown> {
  const response = credential.response as AuthenticatorAssertionResponse &
    AuthenticatorAttestationResponse;
  const json: Record<string, unknown> = {
    id: credential.id,
    rawId: toBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: toBase64Url(response.clientDataJSON),
      authenticatorData: toBase64Url(response.authenticatorData),
    },
  };
  const responseJson = json.response as Record<string, unknown>;
  if ("signature" in response && response.signature) {
    responseJson.signature = toBase64Url(response.signature);
  }
  if ("attestationObject" in response && response.attestationObject) {
    responseJson.attestationObject = toBase64Url(response.attestationObject);
  }
  const getTransports = (credential as { getTransports?: unknown }).getTransports;
  if (typeof getTransports === "function") {
    json.transports = (getTransports as () => unknown).call(credential);
  }
  return json;
}

export interface PasskeyLoginResult {
  redirect?: string;
  authenticated?: boolean;
}

/**
 * One login ceremony: fetch options, prompt the authenticator, verify
 * server-side. With an app context the portal answers with a redirect to
 * the app callback; without one it establishes a management session.
 */
export async function loginWithPasskey(opts: {
  app: string | null;
  returnTo: string;
  mediation?: CredentialMediationRequirement;
}): Promise<PasskeyLoginResult> {
  const options = await passkeyLoginOptions();
  // Conditional mediation can pend forever on devices without a platform
  // authenticator (e.g. an embedded browser shell); abort it after 20s so
  // the background attempt never blocks the explicit-button path.
  const controller = opts.mediation === "conditional" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), 20_000) : undefined;
  let credential: PublicKeyCredential | null;
  try {
    credential = (await navigator.credentials.get({
      publicKey: {
        ...(options as object),
        challenge: fromBase64Url(options.challenge as string),
        ...(controller ? { signal: controller.signal } : {}),
      } as unknown as PublicKeyCredentialRequestOptions,
      mediation: opts.mediation ?? "optional",
    })) as PublicKeyCredential | null;
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!credential) throw new Error("cancelled");
  return passkeyLoginVerify({
    app: opts.app,
    returnTo: opts.returnTo,
    challenge: options.challenge as string,
    response: credentialToJson(credential),
  });
}

/** Register a new passkey for the signed-in portal session. */
export async function registerPasskey(label: string): Promise<void> {
  const options = await registerOptions();
  const user = options.user as Record<string, unknown>;
  let credential: PublicKeyCredential | null;
  try {
    credential = (await navigator.credentials.create({
      publicKey: {
        ...(options as object),
        challenge: fromBase64Url(options.challenge as string),
        user: { ...user, id: fromBase64Url(user.id as string) },
      } as unknown as PublicKeyCredentialCreationOptions,
    })) as PublicKeyCredential | null;
  } catch (cause) {
    // Platform attachment is requested server-side; a NotAllowedError here
    // means the user cancelled or this device has no platform authenticator
    // (e.g. no Touch ID and iCloud Passwords off) — name that explicitly.
    if (cause instanceof DOMException && cause.name === "NotAllowedError") {
      throw new Error(
        "Passkey creation was cancelled, or no platform authenticator is available on this device (enable Touch ID / iCloud Passwords and try again)",
      );
    }
    throw cause;
  }
  if (!credential) throw new Error("cancelled");
  await registerVerify({
    challenge: options.challenge as string,
    label,
    response: credentialToJson(credential),
  });
}
