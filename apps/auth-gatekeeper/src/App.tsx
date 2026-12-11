import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Card, Field, Stack, TextInput } from "@ilovecode33/ui";
import {
  continueToApp,
  fetchMe,
  listPasskeys,
  revokePasskey,
  tokenLogin,
  type CredentialInfo,
} from "./api";
import { isPasskeySupported, loginWithPasskey, registerPasskey } from "./passkeyClient";
import styles from "./App.module.css";

type Mode = "checking" | "login" | "manage";

/**
 * The unified sign-in portal page (built with @ilovecode33/ui):
 * passkey-first sign-in with a recovery-token fallback, then passkey
 * enrollment/revocation management. With an `app` query param, successful
 * sign-in redirects to the app via a one-time code; without one it lands
 * on management.
 */
export function App() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const app = params.get("app");
  const returnTo = params.get("return_to") ?? "/admin";
  const supported = isPasskeySupported();

  const [mode, setMode] = useState<Mode>("checking");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [label, setLabel] = useState("");
  const [credentials, setCredentials] = useState<CredentialInfo[]>([]);

  const loadCredentials = useCallback(async () => {
    try {
      setCredentials(await listPasskeys());
    } catch {
      setCredentials([]);
    }
  }, []);

  const enterManage = useCallback(async () => {
    setMode("manage");
    await loadCredentials();
  }, [loadCredentials]);

  const afterLogin = useCallback(
    async (result: { redirect?: string; authenticated?: boolean }) => {
      if (result.redirect) {
        window.location.href = result.redirect;
        return;
      }
      await enterManage();
    },
    [enterManage],
  );

  const runPasskeyLogin = useCallback(
    async (mediation: CredentialMediationRequirement = "optional") => {
      setBusy(true);
      setError("");
      try {
        const result = await loginWithPasskey({ app, returnTo, mediation });
        await afterLogin(result);
      } catch (cause) {
        if (mediation !== "conditional") {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      } finally {
        setBusy(false);
      }
    },
    [app, returnTo, afterLogin],
  );

  // Boot: existing management session → manage; otherwise login, with an
  // autofill-style conditional passkey prompt when returning to an app.
  useEffect(() => {
    let alive = true;
    void (async () => {
      if (await fetchMe()) {
        if (alive) await enterManage();
        return;
      }
      if (!alive) return;
      setMode("login");
      if (app && supported) void runPasskeyLogin("conditional");
    })();
    return () => {
      alive = false;
    };
  }, [app, enterManage, runPasskeyLogin, supported]);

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
        <header>
          <h1>ilovecode33 Auth</h1>
          <p data-ui="muted">
            {app ? `Sign in to continue to ${app}.` : "Sign in to manage your passkeys."}
          </p>
        </header>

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
              <p data-ui="muted">
                First time here? Sign in with the recovery token — the passkey enrollment panel
                ("Add a passkey") appears right after.
                {app && (
                  <>
                    {" "}
                    To enroll instead of continuing to {app}, open{" "}
                    <a href="/login">the bare login page</a>.
                  </>
                )}
              </p>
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
              {app && (
                <Button block disabled={busy} onClick={() => void continueToSelectedApp()}>
                  Continue to {app}
                </Button>
              )}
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
