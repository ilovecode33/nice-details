import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { useI18n } from "../i18n/I18nContext";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { Button, Card, Field, Segmented, Stack, TextInput, UIFoundation } from "@ilovecode33/ui";
import {
  AdminApiError,
  AUTH_PORTAL_URL,
  checkAdminSession,
  clearStoredLegacyToken,
  createAdminPhoto,
  getAdminSettings,
  getStoredLegacyToken,
  listAdminPhotos,
  loginWithToken,
  logoutAdmin,
  patchAdminPhoto,
  portalLoginUrl,
  purgeAdminPhoto,
  restoreAdminPhoto,
  trashAdminPhoto,
  updateAdminSettings,
  type AdminPhoto,
} from "./api";
import { AdminImageError, processImageFile } from "./processImage";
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
}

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
  const { t, locale } = useI18n();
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

  const [galleryTitle, setGalleryTitle] = useState("");
  const [gallerySubtitle, setGallerySubtitle] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);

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

  const loadSettings = useCallback(async () => {
    try {
      const settings = await getAdminSettings();
      setGalleryTitle(settings.title);
      setGallerySubtitle(settings.subtitle);
    } catch {
      /* settings are best-effort; the list error below covers outages */
    }
  }, []);

  const enterAdmin = useCallback(async () => {
    setAuth("ready");
    await Promise.all([loadList("photos"), loadSettings()]);
  }, [loadList, loadSettings]);

  // On mount: an existing session cookie skips the gate. A token stored by
  // the previous sessionStorage flow is exchanged for a cookie once, then
  // cleared — the page never keeps the raw token again.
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
      const legacy = getStoredLegacyToken();
      if (legacy) {
        try {
          await loginWithToken(legacy);
          clearStoredLegacyToken();
          if (alive) await enterAdmin();
          return;
        } catch {
          clearStoredLegacyToken();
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
    clearStoredLegacyToken();
    setTokenInput("");
    await enterAdmin();
  };

  const signOut = () => {
    void logoutAdmin().catch(() => undefined);
    setPhotos([]);
    setQueue([]);
    setAuth("needed");
    setAuthError("");
  };

  const switchTab = (next: string) => {
    const which = next === "trash" ? "trash" : "photos";
    setTab(which);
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

  const handleFiles = async (incoming: File[]) => {
    const picked = incoming.filter(isImageFile);
    if (picked.length === 0) return;
    const tags = parseTags(batchTags);
    const items: QueueItem[] = picked.map((file) => ({
      key: `q${++queueCounter.current}`,
      name: file.name,
      status: "queued" as QueueStatus,
    }));
    setQueue((prev) => [...items, ...prev]);

    for (let i = 0; i < picked.length; i++) {
      const file = picked[i];
      const key = items[i].key;
      try {
        updateQueueItem(key, { status: "processing" });
        const processed = await processImageFile(file, { tags });
        updateQueueItem(key, { status: "uploading" });
        await createAdminPhoto(processed);
        updateQueueItem(key, { status: "done" });
      } catch (error) {
        updateQueueItem(key, { status: "failed", message: errorMessage(error) });
      }
    }
    if (tab === "photos") await loadList("photos");
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void handleFiles(Array.from(event.dataTransfer.files));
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
      });
      setGalleryTitle(saved.title);
      setGallerySubtitle(saved.subtitle);
      setSettingsSaved(true);
    });
  };

  const statusLabel = (status: QueueStatus): string => t(`admin.status.${status}`);

  return (
    <UIFoundation locale={locale}>
      <main className={styles.page}>
        <Stack gap="lg">
          <header className={styles.header}>
            <div>
              <h1>{t("admin.title")}</h1>
              <p>{t("admin.subtitle")}</p>
            </div>
            <div className={styles["header-actions"]}>
              <LanguageSwitcher />
              <a href="/show" target="_blank" rel="noreferrer">
                <Button variant="plain" size="compact">
                  {t("admin.viewGallery")}
                </Button>
              </a>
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
                        void handleFiles(Array.from(e.target.files ?? []));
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
                        key={photo.id}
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
            </>
          )}
        </Stack>
      </main>
    </UIFoundation>
  );
}
