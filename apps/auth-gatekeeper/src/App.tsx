import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button, Card, Field, Link, Segmented, Stack, TextInput } from "@ilovecode33/ui";
import {
  continueToApp,
  fetchMe,
  listOAuthGrants,
  listPasskeys,
  logoutPortal,
  revokeOAuthGrant,
  revokePasskey,
  tokenLogin,
  type CredentialInfo,
  type OAuthGrantInfo,
} from "./api";
import { isPasskeySupported, loginWithPasskey, registerPasskey } from "./passkeyClient";
import styles from "./App.module.css";

type Mode = "checking" | "login" | "manage" | "apps" | "continue";

/** Same-origin relative path check for post-login returns (mirrors the Worker's validateReturnTo). */
function isSafeRelativePath(value: string): boolean {
  return (
    value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && value.length <= 512
  );
}

/**
 * The unified sign-in portal (built with @ilovecode33/ui), split by purpose:
 *
 * - **Handoff flow** (`/login?app=…&return_to=…`): the redirect page an app
 *   sends unauthenticated users to. Its only jobs are to authenticate the
 *   human (passkey, recovery-token fallback) and hand a one-time code back
 *   to the app. It never shows enrollment/management.
 * - **Management flow** (`/manage`, or bare `/login` without an app): sign
 *   in (passkey or recovery token) to establish a portal session, then
 *   enroll/revoke passkeys. It never redirects to an app.
 * - **Authorized apps flow** (`/apps`): the OAuth grants the owner has
 *   given to clients (e.g. MCP servers), on their own page — separate
 *   from passkey management. Revoking here kills that grant's tokens.
 *
 * Both signed-in states (manage, and handoff "continue") offer an active
 * Sign out that revokes the portal session server-side via
 * `POST /api/auth/logout`. That ends only the portal session; sessions
 * already handed to apps are separate cookies and stay valid until the
 * app's own sign-out/expiry.
 */
export function App() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const app = params.get("app");
  const returnToParam = params.get("return_to");
  const returnTo = returnToParam ?? "/admin";
  const supported = isPasskeySupported();
  const pageKind: "handoff" | "manage" | "apps" = window.location.pathname.startsWith("/apps")
    ? "apps"
    : !app || window.location.pathname.startsWith("/manage")
      ? "manage"
      : "handoff";

  const [mode, setMode] = useState<Mode>("checking");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [label, setLabel] = useState("");
  const [credentials, setCredentials] = useState<CredentialInfo[]>([]);
  const [grants, setGrants] = useState<OAuthGrantInfo[]>([]);

  const loadCredentials = useCallback(async () => {
    try {
      setCredentials(await listPasskeys());
    } catch {
      setCredentials([]);
    }
  }, []);

  const loadGrants = useCallback(async () => {
    try {
      setGrants(await listOAuthGrants());
    } catch {
      setGrants([]);
    }
  }, []);

  const enterManage = useCallback(async () => {
    setMode("manage");
    await loadCredentials();
  }, [loadCredentials]);

  const enterApps = useCallback(async () => {
    setMode("apps");
    await loadGrants();
  }, [loadGrants]);

  const afterLogin = useCallback(
    async (result: { redirect?: string; authenticated?: boolean }) => {
      if (result.redirect) {
        window.location.href = result.redirect;
        return;
      }
      // No-app (management/OAuth-authorize) sign-in with an explicit
      // return_to (e.g. back to /authorize once the portal session
      // cookie exists): go there instead of the management home.
      if (!app && returnToParam && isSafeRelativePath(returnToParam)) {
        window.location.href = returnToParam;
        return;
      }
      if (pageKind === "apps") await enterApps();
      else await enterManage();
    },
    [app, enterApps, enterManage, pageKind, returnToParam],
  );

  const loginInFlight = useRef(false);
  const runPasskeyLogin = useCallback(
    async (mediation: CredentialMediationRequirement = "optional") => {
      // Browsers allow exactly one WebAuthn request at a time; a second call
      // fails with "A request is already pending". Guard re-entry so rapid
      // double-clicks (or a leftover conditional attempt) can't collide.
      if (loginInFlight.current) return;
      loginInFlight.current = true;
      const interactive = mediation !== "conditional";
      if (interactive) setBusy(true);
      setError("");
      try {
        const result = await loginWithPasskey({ app, returnTo, mediation });
        await afterLogin(result);
      } catch (cause) {
        if (interactive) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      } finally {
        loginInFlight.current = false;
        if (interactive) setBusy(false);
      }
    },
    [app, returnTo, afterLogin],
  );

  // Boot by flow kind: an existing portal session goes straight to the
  // kind's home (continue for handoff, manage for management); otherwise
  // sign-in, with conditional autofill only on the handoff page.
  useEffect(() => {
    let alive = true;
    void (async () => {
      if (await fetchMe()) {
        if (!alive) return;
        if (pageKind === "handoff") setMode("continue");
        else if (pageKind === "apps") await enterApps();
        else await enterManage();
        return;
      }
      if (!alive) return;
      setMode("login");
      // No conditional-autofill attempt on mount: this page has no username
      // field for it to attach to, and a pending conditional request makes
      // the explicit button fail with "A request is already pending".
    })();
    return () => {
      alive = false;
    };
  }, [enterApps, enterManage, pageKind, runPasskeyLogin]);

  const submitToken = async (event: FormEvent) => {
    event.preventDefault();
    const value = token.trim();
    if (!value) return;
    setBusy(true);
    setError("");
    try {
      const result = await tokenLogin(value, app, returnTo);
      setToken("");
      await afterLogin(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const submitRegister = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await registerPasskey(label);
      setLabel("");
      await loadCredentials();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    setBusy(true);
    setError("");
    try {
      await revokePasskey(id);
      await loadCredentials();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    setError("");
    try {
      await logoutPortal();
      setCredentials([]);
      setGrants([]);
      setMode("login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  /** Switch management views in place (no navigation); URL follows via replaceState. */
  const switchView = (next: string) => {
    const view = next === "apps" ? "apps" : "manage";
    window.history.replaceState(null, "", view === "apps" ? "/apps" : "/manage");
    if (view === "apps") void enterApps();
    else void enterManage();
  };

  const revokeGrant = async (id: string) => {
    setBusy(true);
    setError("");
    try {
      await revokeOAuthGrant(id);
      await loadGrants();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const continueToSelectedApp = async () => {
    if (!app) return;
    setBusy(true);
    setError("");
    try {
      const result = await continueToApp(app, returnTo);
      await afterLogin(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.page}>
      <Stack gap="lg">
        <header className={styles.brand}>
          <img src="/icon.svg" alt="" width={40} height={40} />
          <div>
            <h1>ilovecode33 Auth</h1>
            <p data-ui="muted">
              {pageKind === "handoff"
                ? `Sign in to continue to ${app}.`
                : pageKind === "apps"
                  ? "Sign in to manage authorized apps."
                  : "Sign in to manage your passkeys."}
            </p>
          </div>
        </header>

        {(mode === "manage" || mode === "apps") && (
          <Segmented
            label="Management"
            value={mode}
            onChange={switchView}
            options={[
              { value: "manage", label: "Passkeys" },
              { value: "apps", label: "Authorized apps" },
            ]}
          />
        )}

        {mode === "checking" && <p data-ui="muted">Loading…</p>}

        {mode === "login" && (
          <Card title="Sign in">
            <div className={styles.section}>
              {supported ? (
                <Button
                  variant="primary"
                  block
                  disabled={busy}
                  onClick={() => void runPasskeyLogin()}
                >
                  Sign in with passkey
                </Button>
              ) : (
                <p data-ui="muted">Passkeys are not supported in this browser.</p>
              )}
              <form onSubmit={submitToken} className={styles.form}>
                <Field label="Recovery token">
                  <TextInput
                    type="password"
                    autoComplete="current-password"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                  />
                </Field>
                <Button type="submit" disabled={busy || !token.trim()}>
                  Use recovery token
                </Button>
              </form>
              {pageKind === "handoff" ? (
                <p data-ui="muted">
                  Enroll or revoke passkeys on the <Link href="/manage">management page</Link>.
                </p>
              ) : (
                <p data-ui="muted">
                  First time here? Sign in with the recovery token, then enroll your passkey below.
                </p>
              )}
            </div>
          </Card>
        )}

        {mode === "manage" && (
          <Card title="Your passkeys">
            <div className={styles.section}>
              <form onSubmit={submitRegister} className={styles.form}>
                <Field label="Passkey label">
                  <TextInput
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. MacBook"
                  />
                </Field>
                <Button variant="primary" type="submit" disabled={busy}>
                  Add a passkey
                </Button>
              </form>
              {credentials.length === 0 ? (
                <p data-ui="muted">No passkeys enrolled yet.</p>
              ) : (
                <ul className={styles.list}>
                  {credentials.map((credential) => (
                    <li key={credential.id} className={styles.item}>
                      <span>
                        {credential.label}{" "}
                        <small data-ui="muted">
                          {new Date(credential.createdAt).toLocaleDateString()}
                        </small>
                      </span>
                      <Button
                        variant="destructive"
                        size="compact"
                        disabled={busy}
                        onClick={() => void revoke(credential.id)}
                      >
                        Revoke
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="plain" disabled={busy} onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </Card>
        )}

        {mode === "apps" && (
          <Card title="Authorized apps">
            <div className={styles.section}>
              <p data-ui="muted">
                Apps you authorized through OAuth (for example an MCP client). Revoking an app
                immediately invalidates all its access and refresh tokens.
              </p>
              {grants.length === 0 ? (
                <p data-ui="muted">No apps are currently authorized.</p>
              ) : (
                <ul className={styles.list}>
                  {grants.map((grant) => (
                    <li key={grant.id} className={styles.item}>
                      <span>
                        {grant.clientName}{" "}
                        <small data-ui="muted">
                          {grant.scope.join(" ")} ·{" "}
                          {new Date(grant.createdAt * 1000).toLocaleDateString()}
                          {grant.expiresAt
                            ? ` · until ${new Date(grant.expiresAt * 1000).toLocaleDateString()}`
                            : ""}
                        </small>
                      </span>
                      <Button
                        variant="destructive"
                        size="compact"
                        disabled={busy}
                        onClick={() => void revokeGrant(grant.id)}
                      >
                        Revoke
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="plain" disabled={busy} onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </Card>
        )}

        {mode === "continue" && app && (
          <Card title={app}>
            <div className={styles.section}>
              <p data-ui="muted">You are signed in.</p>
              <Button
                variant="primary"
                block
                disabled={busy}
                onClick={() => void continueToSelectedApp()}
              >
                Continue to {app}
              </Button>
              <Button variant="plain" block disabled={busy} onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </Card>
        )}

        {error && (
          <p data-ui="error" role="alert">
            {error}
          </p>
        )}
      </Stack>
    </main>
  );
}
