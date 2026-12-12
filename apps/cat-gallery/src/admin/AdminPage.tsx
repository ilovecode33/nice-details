import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { useI18n } from "../i18n/I18nContext";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { Button, Card, Field, Link, Segmented, SliderRow, Stack, TextInput } from "@ilovecode33/ui";
import {
  AdminApiError,
  attachAdminOriginal,
  AUTH_PORTAL_URL,
  checkAdminSession,
  createAdminApiKey,
  createAdminPhoto,
  getAdminSettings,
  listAdminApiKeys,
  listAdminOAuthGrants,
  listAdminPhotos,
  loginWithToken,
  logoutAdmin,
  patchAdminPhoto,
  portalLoginUrl,
  purgeAdminPhoto,
  restoreAdminPhoto,
  revokeAdminApiKey,
  revokeAdminOAuthGrant,
  trashAdminPhoto,
  updateAdminSettings,
  type AdminPhoto,
  type ApiKeyScope,
  type ApiKeySummary,
  type OAuthGrantSummary,
} from "./api";
import { AdminImageError, processImageFile } from "./processImage";
import { clampSpeed, SPEED_MAX, SPEED_MIN, SPEED_STEP } from "../utils/speed";
import { createRequestPool, type RequestPool } from "./requestPool";
import { PhotoCard, type PhotoPatch } from "./PhotoCard";
import styles from "./AdminPage.module.css";

type AuthState = "checking" | "needed" | "ready" | "unconfigured";
type ListTab = "photos" | "trash";
type QueueStatus = "queued" | "processing" | "uploading" | "done" | "failed";

interface QueueItem {
  key: string;
  name: string;
  status: QueueStatus;
  message?: string;
  /** Local object URL shown instantly while the file processes/uploads. */
  previewUrl?: string;
}

/**
 * Upload pipeline concurrency. Decoding is serialized (one full-size
 * bitmap in memory at a time); HTTP requests run through a small pool
 * so variant uploads for the next photos are not blocked behind a
 * multi-MB original attach.
 */
const PROCESS_CONCURRENCY = 1;
const REQUEST_CONCURRENCY = 2;

const isImageFile = (f: File) =>
  f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(f.name);

const parseTags = (value: string): string[] =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

/**
 * Web admin for the Cloudflare-closed-loop gallery: token gate, browser
 * uploads (conversion happens here, the Worker only catalogs), photo
 * management with trash, and gallery title/subtitle settings. Deliberately
 * independent of the realtime GalleryContext — the Worker API is the
 * only backend this page talks to.
 */
export default function AdminPage() {
  const { t } = useI18n();
  const [auth, setAuth] = useState<AuthState>("checking");
  const [tokenInput, setTokenInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<ListTab>("photos");
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [listError, setListError] = useState("");
  const [busy, setBusy] = useState(false);

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [batchTags, setBatchTags] = useState("");
  const [dragging, setDragging] = useState(false);
  const queueCounter = useRef(0);
  const poolsRef = useRef<{ process: RequestPool; request: RequestPool } | null>(null);
  if (!poolsRef.current) {
    poolsRef.current = {
      process: createRequestPool(PROCESS_CONCURRENCY),
      request: createRequestPool(REQUEST_CONCURRENCY),
    };
  }
  const tabRef = useRef<ListTab>("photos");
  const pendingUploads = useRef(0);
  const previewUrls = useRef<Set<string>>(new Set());

  const revokePreviewUrls = useCallback(() => {
    for (const url of previewUrls.current) URL.revokeObjectURL(url);
    previewUrls.current.clear();
  }, []);

  // Object URLs are only for instant queue thumbnails; release on unmount.
  useEffect(() => revokePreviewUrls, [revokePreviewUrls]);

  const [gallerySpeed, setGallerySpeed] = useState(1);
  const [galleryTitle, setGalleryTitle] = useState("");
  const [gallerySubtitle, setGallerySubtitle] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Temporary API keys for the MCP endpoint (minted under this passkey
  // session; raw key shown once). List state never holds raw secrets.
  const [apiKeys, setApiKeys] = useState<ApiKeySummary[]>([]);
  const [apiKeysError, setApiKeysError] = useState("");
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [newKeyScope, setNewKeyScope] = useState<ApiKeyScope>("upload");
  const [newKeyExpiryHours, setNewKeyExpiryHours] = useState("168");
  const [createdKeyToken, setCreatedKeyToken] = useState("");
  const [createdKeyCopied, setCreatedKeyCopied] = useState(false);

  // OAuth grants ("Authorized apps"): client-side state holds only
  // summaries — tokens themselves never reach this page.
  const [oauthGrants, setOAuthGrants] = useState<OAuthGrantSummary[]>([]);
  const [oauthGrantsError, setOAuthGrantsError] = useState("");

  const loadList = useCallback(
    async (which: ListTab) => {
      try {
        setPhotos(await listAdminPhotos(which === "trash"));
        setListError("");
      } catch {
        setListError(t("admin.loadFailed"));
      }
    },
    [t],
  );

  const loadApiKeys = useCallback(async () => {
    try {
      setApiKeys(await listAdminApiKeys());
      setApiKeysError("");
    } catch {
      setApiKeysError(t("admin.apiKeysLoadFailed"));
    }
  }, [t]);

  const loadOAuthGrants = useCallback(async () => {
    try {
      setOAuthGrants(await listAdminOAuthGrants());
      setOAuthGrantsError("");
    } catch {
      setOAuthGrantsError(t("admin.oauthGrantsLoadFailed"));
    }
  }, [t]);

  const loadSettings = useCallback(async () => {
    try {
      const settings = await getAdminSettings();
      setGalleryTitle(settings.title);
      setGallerySubtitle(settings.subtitle);
      setGallerySpeed(clampSpeed(settings.speed));
    } catch {
      /* settings are best-effort; the list error below covers outages */
    }
  }, []);

  const enterAdmin = useCallback(async () => {
    setAuth("ready");
    await Promise.all([loadList("photos"), loadSettings(), loadApiKeys(), loadOAuthGrants()]);
  }, [loadList, loadSettings, loadApiKeys, loadOAuthGrants]);

  // On mount: an existing session cookie skips the gate.
  useEffect(() => {
    let alive = true;
    const boot = async () => {
      try {
        await checkAdminSession();
        if (alive) await enterAdmin();
        return;
      } catch (error) {
        if (!alive) return;
        if (error instanceof AdminApiError && error.status === 503) {
          setAuth("unconfigured");
          return;
        }
      }
      if (alive) setAuth("needed");
    };
    void boot();
    return () => {
      alive = false;
    };
  }, [enterAdmin]);

  const connect = async (event: FormEvent) => {
    event.preventDefault();
    const token = tokenInput.trim();
    if (!token) return;
    setAuthError("");
    try {
      await loginWithToken(token);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 503) {
        setAuth("unconfigured");
      } else {
        setAuthError(t("admin.unauthorized"));
      }
      return;
    }
    setTokenInput("");
    await enterAdmin();
  };

  const signOut = () => {
    void logoutAdmin().catch(() => undefined);
    revokePreviewUrls();
    setPhotos([]);
    setQueue([]);
    setAuth("needed");
    setAuthError("");
  };

  const switchTab = (next: string) => {
    const which = next === "trash" ? "trash" : "photos";
    tabRef.current = which;
    setTab(which);
    // Never render one tab's list under the other: clear first, then load.
    // Card keys also carry the tab prefix below, so switching remounts
    // every card instead of reusing instances (and their edit drafts).
    setPhotos([]);
    setListError("");
    void loadList(which);
  };

  const updateQueueItem = (key: string, patch: Partial<QueueItem>) =>
    setQueue((items) => items.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const errorMessage = (error: unknown): string => {
    if (error instanceof AdminImageError) {
      if (error.code === "heic-unsupported") return t("admin.heicUnsupported");
      if (error.code === "webp-unsupported") return t("admin.webpUnsupported");
      return t("admin.decodeFailed");
    }
    return error instanceof Error ? error.message : String(error);
  };

  /**
   * One file's background pipeline: convert (serialized pool) → upload
   * variants through the request pool → insert into the list right away
   * → attach the original afterwards without blocking on it. The caller
   * (file picker) returns immediately; failures land on the queue item.
   */
  const runUploadItem = async (item: QueueItem, file: File, tags: string[]): Promise<void> => {
    const pools = poolsRef.current as { process: RequestPool; request: RequestPool };
    try {
      const processed = await pools.process.submit(() => {
        updateQueueItem(item.key, { status: "processing" });
        return processImageFile(file, { tags });
      });
      updateQueueItem(item.key, { status: "uploading" });
      const photo = await pools.request.submit(() => createAdminPhoto(processed));
      if (tabRef.current === "photos") {
        setPhotos((prev) =>
          prev.some((p) => p.id === photo.id)
            ? prev.map((p) => (p.id === photo.id ? photo : p))
            : [photo, ...prev],
        );
      }
      updateQueueItem(item.key, { status: "done" });
      // The photo is already live; the original archive upload trails
      // behind through the same request pool and never fails the item.
      void pools.request
        .submit(() => attachAdminOriginal(photo.id, processed.original))
        .catch(() => {
          updateQueueItem(item.key, { message: t("admin.originalUploadFailed") });
        });
    } catch (error) {
      updateQueueItem(item.key, { status: "failed", message: errorMessage(error) });
    } finally {
      pendingUploads.current -= 1;
      if (pendingUploads.current === 0) void loadList(tabRef.current);
    }
  };

  const handleFiles = (incoming: File[]) => {
    const picked = incoming.filter(isImageFile);
    if (picked.length === 0) return;
    const tags = parseTags(batchTags);
    const items: QueueItem[] = picked.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      return {
        key: `q${++queueCounter.current}`,
        name: file.name,
        status: "queued" as QueueStatus,
        previewUrl,
      };
    });
    setQueue((prev) => [...items, ...prev]);
    picked.forEach((file, i) => {
      pendingUploads.current += 1;
      void runUploadItem(items[i], file, tags);
    });
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    handleFiles(Array.from(event.dataTransfer.files));
  };

  const withBusy = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handlePatch = (id: string, patch: PhotoPatch) =>
    withBusy(async () => {
      const updated = await patchAdminPhoto(id, patch);
      setPhotos((prev) => prev.map((p) => (p.id === id ? updated : p)));
    });

  const handleTrash = (id: string) =>
    withBusy(async () => {
      await trashAdminPhoto(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    });

  const handleRestore = (id: string) =>
    withBusy(async () => {
      await restoreAdminPhoto(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    });

  const handlePurge = (id: string) =>
    withBusy(async () => {
      await purgeAdminPhoto(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    });

  const saveSettings = (event: FormEvent) => {
    event.preventDefault();
    void withBusy(async () => {
      const saved = await updateAdminSettings({
        title: galleryTitle,
        subtitle: gallerySubtitle,
        speed: gallerySpeed,
      });
      setGalleryTitle(saved.title);
      setGallerySubtitle(saved.subtitle);
      setGallerySpeed(saved.speed);
      setSettingsSaved(true);
    });
  };

  const createKey = (event: FormEvent) => {
    event.preventDefault();
    void withBusy(async () => {
      const created = await createAdminApiKey({
        label: newKeyLabel.trim(),
        scope: newKeyScope,
        expiresInHours: Number(newKeyExpiryHours),
      });
      setCreatedKeyToken(created.token);
      setCreatedKeyCopied(false);
      await loadApiKeys();
    });
  };

  const revokeKey = (id: string) =>
    withBusy(async () => {
      await revokeAdminApiKey(id);
      await loadApiKeys();
    });

  const copyCreatedKey = () => {
    void navigator.clipboard
      ?.writeText(createdKeyToken)
      .then(() => setCreatedKeyCopied(true))
      .catch(() => undefined);
  };

  const revokeGrant = (id: string) =>
    withBusy(async () => {
      await revokeAdminOAuthGrant(id);
      await loadOAuthGrants();
    });

  const formatKeyTime = (iso: string | null): string =>
    iso ? iso.replace("T", " ").slice(0, 16) : t("admin.apiKeyNever");

  const statusLabel = (status: QueueStatus): string => t(`admin.status.${status}`);

  return (
    <main className={styles.page}>
      <Stack gap="lg">
        <header className={styles.header}>
          <div>
            <h1>{t("admin.title")}</h1>
            <p>{t("admin.subtitle")}</p>
          </div>
          <div className={styles["header-actions"]}>
            <LanguageSwitcher />
            <Link href="/show" target="_blank" rel="noreferrer">
              <Button variant="plain" size="compact">
                {t("admin.viewGallery")}
              </Button>
            </Link>
            {auth === "ready" && (
              <Button variant="plain" size="compact" onClick={signOut}>
                {t("admin.signOut")}
              </Button>
            )}
          </div>
        </header>

        {auth === "checking" && <p data-ui="muted">{t("common.loading")}</p>}

        {auth === "unconfigured" && (
          <Card title={t("admin.title")}>
            <p data-ui="error">{t("admin.notConfigured")}</p>
          </Card>
        )}

        {auth === "needed" && (
          <div className={styles.gate}>
            <Card title={t("admin.title")}>
              {AUTH_PORTAL_URL && (
                <div className={styles["portal-signin"]}>
                  <Button
                    variant="primary"
                    block
                    onClick={() => {
                      window.location.href = portalLoginUrl("/admin");
                    }}
                  >
                    {t("admin.portalPasskey")}
                  </Button>
                  <p className={styles.hint}>{t("admin.portalHint")}</p>
                </div>
              )}
              {/* Token entry is a local-dev fallback only: when a portal URL
                  resolves (production/preview workers.dev), the gate is
                  passkey-only. The Bearer token still works for scripts and
                  for curl session exchange (POST /api/admin/session). */}
              {!AUTH_PORTAL_URL && (
                <form onSubmit={connect}>
                  <Field label={t("admin.tokenLabel")}>
                    <TextInput
                      type="password"
                      autoComplete="current-password"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                    />
                  </Field>
                  <p className={styles.hint}>{t("admin.tokenHint")}</p>
                  {authError && <p data-ui="error">{authError}</p>}
                  <Button variant="primary" type="submit" disabled={!tokenInput.trim()}>
                    {t("admin.connect")}
                  </Button>
                </form>
              )}
            </Card>
          </div>
        )}

        {auth === "ready" && (
          <>
            <Card title={t("admin.uploadTitle")}>
              <p className={styles.hint}>{t("admin.uploadHint")}</p>
              <div
                className={`${styles["pick-zone"]} ${dragging ? styles.dragging : ""}`}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <label className={styles["pick-button"]}>
                  {t("admin.pick")}
                  <input
                    type="file"
                    multiple
                    accept="image/*,.heic,.heif"
                    onChange={(e) => {
                      handleFiles(Array.from(e.target.files ?? []));
                      e.target.value = "";
                    }}
                  />
                </label>
                <p>{t("admin.dropHint")}</p>
              </div>
              <Field label={t("admin.tags")}>
                <TextInput
                  value={batchTags}
                  onChange={(e) => setBatchTags(e.target.value)}
                  placeholder={t("admin.tagsPlaceholder")}
                />
              </Field>
              {queue.length > 0 && (
                <ul className={styles.queue}>
                  {queue.map((item) => (
                    <li className={styles["queue-item"]} key={item.key}>
                      {item.previewUrl && (
                        <img className={styles["queue-thumb"]} src={item.previewUrl} alt="" />
                      )}
                      <span className={styles["queue-name"]} title={item.name}>
                        {item.name}
                      </span>
                      <span className={styles["queue-status"]} data-state={item.status}>
                        {statusLabel(item.status)}
                      </span>
                      {item.message && (
                        <span className={styles["queue-error"]}>{item.message}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={t(tab === "photos" ? "admin.photos" : "admin.trash")}>
              <Segmented
                label={t("admin.photos")}
                value={tab}
                onChange={switchTab}
                options={[
                  { value: "photos", label: t("admin.photos") },
                  { value: "trash", label: t("admin.trash") },
                ]}
              />
              <p className={styles.hint}>{t("admin.photoCount", { count: photos.length })}</p>
              {listError && <p data-ui="error">{listError}</p>}
              {photos.length === 0 ? (
                <p className={styles.hint}>
                  {tab === "photos" ? t("admin.emptyPhotos") : t("admin.emptyTrash")}
                </p>
              ) : (
                <div className={styles.grid}>
                  {photos.map((photo) => (
                    <PhotoCard
                      key={`${tab}:${photo.id}`}
                      photo={photo}
                      trashed={tab === "trash"}
                      busy={busy}
                      onPatch={handlePatch}
                      onTrash={handleTrash}
                      onRestore={handleRestore}
                      onPurge={handlePurge}
                    />
                  ))}
                </div>
              )}
            </Card>

            <Card title={t("admin.settingsTitle")}>
              <form onSubmit={saveSettings}>
                <div className={styles["settings-row"]}>
                  <Field label={t("admin.galleryTitle")}>
                    <TextInput
                      value={galleryTitle}
                      onChange={(e) => {
                        setGalleryTitle(e.target.value);
                        setSettingsSaved(false);
                      }}
                    />
                  </Field>
                  <Field label={t("admin.gallerySubtitle")}>
                    <TextInput
                      value={gallerySubtitle}
                      onChange={(e) => {
                        setGallerySubtitle(e.target.value);
                        setSettingsSaved(false);
                      }}
                    />
                  </Field>
                </div>
                <SliderRow
                  label={t("admin.speed")}
                  min={SPEED_MIN}
                  max={SPEED_MAX}
                  step={SPEED_STEP}
                  value={gallerySpeed}
                  fmt={(v) => `${v}×`}
                  onChange={(v) => {
                    setGallerySpeed(clampSpeed(v));
                    setSettingsSaved(false);
                  }}
                />
                <div className={styles["settings-actions"]}>
                  <Button variant="primary" type="submit" disabled={busy}>
                    {t("admin.saveSettings")}
                  </Button>
                  {settingsSaved && (
                    <span className={styles["saved-note"]} aria-live="polite">
                      {t("admin.saved")}
                    </span>
                  )}
                </div>
              </form>
            </Card>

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
                          onClick={() => void revokeKey(key.id)}
                        >
                          {t("admin.apiKeyRevoke")}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={t("admin.oauthGrantsTitle")}>
              <p className={styles.hint}>{t("admin.oauthGrantsHint")}</p>
              {oauthGrantsError && <p data-ui="error">{oauthGrantsError}</p>}
              {oauthGrants.length === 0 ? (
                <p className={styles.hint}>{t("admin.oauthGrantsEmpty")}</p>
              ) : (
                <ul className={styles["api-key-list"]}>
                  {oauthGrants.map((grant) => (
                    <li className={styles["api-key-item"]} key={grant.id}>
                      <span className={styles["api-key-label"]}>
                        {grant.clientName || grant.clientId}
                      </span>
                      <span className={styles["queue-status"]}>
                        {grant.scope === "manage"
                          ? t("admin.apiKeyScopeManage")
                          : t("admin.apiKeyScopeUpload")}
                      </span>
                      <span className={styles["queue-status"]}>
                        {t("admin.oauthGrantedAt")} {formatKeyTime(grant.createdAt)}
                      </span>
                      <span className={styles["queue-status"]}>
                        {grant.revokedAt
                          ? t("admin.apiKeyRevoked")
                          : grant.refreshExpiresAt
                            ? `${t("admin.oauthRefreshExpires")} ${formatKeyTime(grant.refreshExpiresAt)}`
                            : t("admin.apiKeyNever")}
                      </span>
                      {!grant.revokedAt && (
                        <Button
                          variant="destructive"
                          size="compact"
                          disabled={busy}
                          onClick={() => void revokeGrant(grant.id)}
                        >
                          {t("admin.apiKeyRevoke")}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
      </Stack>
    </main>
  );
}
