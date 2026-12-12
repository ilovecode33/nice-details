import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useI18n } from "../i18n/I18nContext";
import { Button, Card, Field, Segmented, TextInput } from "@ilovecode33/ui";
import {
  createAdminApiKey,
  listAdminApiKeys,
  revokeAdminApiKey,
  type ApiKeyScope,
  type ApiKeySummary,
} from "./api";
import styles from "./AdminPage.module.css";

/**
 * Temporary API-key management for the MCP endpoint — its own card on
 * the dedicated MCP view of `/admin` (see AdminPage's view switcher),
 * deliberately separate from photo management. Minted under the
 * caller's passkey session; the raw key is shown exactly once. List
 * state never holds raw secrets beyond the just-created one.
 */
export function ApiKeysCard() {
  const { t } = useI18n();
  const [apiKeys, setApiKeys] = useState<ApiKeySummary[]>([]);
  const [apiKeysError, setApiKeysError] = useState("");
  const [busy, setBusy] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [newKeyScope, setNewKeyScope] = useState<ApiKeyScope>("upload");
  const [newKeyExpiryHours, setNewKeyExpiryHours] = useState("168");
  const [createdKeyToken, setCreatedKeyToken] = useState("");
  const [createdKeyCopied, setCreatedKeyCopied] = useState(false);

  const loadApiKeys = useCallback(async () => {
    try {
      setApiKeys(await listAdminApiKeys());
      setApiKeysError("");
    } catch {
      setApiKeysError(t("admin.apiKeysLoadFailed"));
    }
  }, [t]);

  useEffect(() => {
    void loadApiKeys();
  }, [loadApiKeys]);

  const formatKeyTime = (iso: string | null): string =>
    iso ? iso.replace("T", " ").slice(0, 16) : t("admin.apiKeyNever");

  const createKey = (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    void createAdminApiKey({
      label: newKeyLabel.trim(),
      scope: newKeyScope,
      expiresInHours: Number(newKeyExpiryHours),
    })
      .then(async (created) => {
        setCreatedKeyToken(created.token);
        setCreatedKeyCopied(false);
        await loadApiKeys();
      })
      .catch((error: unknown) => {
        setApiKeysError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => setBusy(false));
  };

  const revokeKey = (id: string) => {
    setBusy(true);
    void revokeAdminApiKey(id)
      .then(() => loadApiKeys())
      .catch((error: unknown) => {
        setApiKeysError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => setBusy(false));
  };

  const copyCreatedKey = () => {
    void navigator.clipboard
      ?.writeText(createdKeyToken)
      .then(() => setCreatedKeyCopied(true))
      .catch(() => undefined);
  };

  return (
    <Card title={t("admin.apiKeysTitle")}>
      <p className={styles.hint}>{t("admin.apiKeysHint")}</p>
      <form onSubmit={createKey} className={styles["api-key-form"]}>
        <Field label={t("admin.apiKeyLabel")}>
          <TextInput
            value={newKeyLabel}
            onChange={(e) => setNewKeyLabel(e.target.value)}
            placeholder={t("admin.apiKeyLabelPlaceholder")}
          />
        </Field>
        <Field label={t("admin.apiKeyScope")}>
          <Segmented
            label={t("admin.apiKeyScope")}
            value={newKeyScope}
            onChange={(next) => setNewKeyScope(next === "manage" ? "manage" : "upload")}
            options={[
              { value: "upload", label: t("admin.apiKeyScopeUpload") },
              { value: "manage", label: t("admin.apiKeyScopeManage") },
            ]}
          />
        </Field>
        <Field label={t("admin.apiKeyExpiry")}>
          <Segmented
            label={t("admin.apiKeyExpiry")}
            value={newKeyExpiryHours}
            onChange={setNewKeyExpiryHours}
            options={[
              { value: "24", label: t("admin.apiKeyExpiry24h") },
              { value: "168", label: t("admin.apiKeyExpiry7d") },
              { value: "720", label: t("admin.apiKeyExpiry30d") },
              { value: "2160", label: t("admin.apiKeyExpiry90d") },
              { value: "8760", label: t("admin.apiKeyExpiry1y") },
            ]}
          />
        </Field>
        <div className={styles["settings-actions"]}>
          <Button variant="primary" type="submit" disabled={busy}>
            {t("admin.apiKeyCreate")}
          </Button>
        </div>
      </form>
      {createdKeyToken && (
        <div className={styles["api-key-created"]}>
          <p className={styles.hint}>{t("admin.apiKeyOnce")}</p>
          <code className={styles["api-key-value"]}>{createdKeyToken}</code>
          <Button variant="plain" size="compact" onClick={copyCreatedKey}>
            {t("admin.apiKeyCopy")}
          </Button>
          {createdKeyCopied && (
            <span className={styles["saved-note"]} aria-live="polite">
              {t("admin.apiKeyCopied")}
            </span>
          )}
        </div>
      )}
      {apiKeysError && <p data-ui="error">{apiKeysError}</p>}
      {apiKeys.length === 0 ? (
        <p className={styles.hint}>{t("admin.apiKeysEmpty")}</p>
      ) : (
        <ul className={styles["api-key-list"]}>
          {apiKeys.map((key) => (
            <li className={styles["api-key-item"]} key={key.id}>
              <span className={styles["api-key-label"]}>{key.label || key.id}</span>
              <span className={styles["queue-status"]}>
                {key.scope === "manage"
                  ? t("admin.apiKeyScopeManage")
                  : t("admin.apiKeyScopeUpload")}
              </span>
              <span className={styles["queue-status"]}>
                {key.revokedAt
                  ? t("admin.apiKeyRevoked")
                  : `${t("admin.apiKeyExpires")} ${formatKeyTime(key.expiresAt)}`}
              </span>
              <span className={styles["queue-status"]}>
                {t("admin.apiKeyLastUsed")} {formatKeyTime(key.lastUsedAt)}
              </span>
              {!key.revokedAt && (
                <Button
                  variant="destructive"
                  size="compact"
                  disabled={busy}
                  onClick={() => revokeKey(key.id)}
                >
                  {t("admin.apiKeyRevoke")}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
