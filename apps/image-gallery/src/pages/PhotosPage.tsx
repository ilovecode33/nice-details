import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import QRCode from "qrcode";
import { useGallery } from "../context/GalleryContext";
import { useI18n } from "../i18n/I18nContext";
import { useUploader } from "../utils/useUploader";
import { useIsMobile } from "../utils/device";
import { Button, Card, EmptyState, Field, Select, Stack, StatusStat, TextInput } from "../ui";
import type { TranslationKey } from "../i18n/translations";
import styles from "./PhotosPage.module.css";
import partsStyles from "../components/DashboardParts.module.css";

type SortMode = "stable" | "newest" | "oldest" | "title";

const SORT_OPTIONS: Array<{ value: SortMode; label: TranslationKey }> = [
  { value: "stable", label: "photos.sortStable" },
  { value: "newest", label: "photos.sortNewest" },
  { value: "oldest", label: "photos.sortOldest" },
  { value: "title", label: "photos.sortTitle" },
];
const isImage = (f: File) =>
  f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif|jxl|heic|heif|dng)$/i.test(f.name);

/**
 * One page for both uploading and managing photos — the primary photo
 * experience on every device. The picker sits at the top, the
 * gallery follows; the desktop QR/scanner helper is a collapsible section.
 *
 * Pipeline (three parts):
 *  1. raw upload -> job queued (skeleton appears immediately via jobs table)
 *  2. gallery WebP done -> inserted into images -> visible on /show display
 *  3. console thumbnail (dedicated /uploads/thumbs/ path) replaces the skeleton here
 */
export default function PhotosPage() {
  const { images, ordered, loading, jobs, avgDurationMs, removeImage, editImage } = useGallery();
  const { t } = useI18n();
  const { send } = useUploader();
  const isMobile = useIsMobile();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tags, setTags] = useState("");
  const [dragging, setDragging] = useState(false);
  const [qrOpen, setQrOpen] = useState(!isMobile);
  const [baseUrl, setBaseUrl] = useState(() => window.location.origin);
  const [qr, setQr] = useState("");
  const urlRef = useRef<HTMLInputElement>(null);

  const [sort, setSort] = useState<SortMode>("stable");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTags, setEditTags] = useState("");

  // QR points at this page so an iPhone on the same LAN can just scan it.
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(`${baseUrl.replace(/\/+$/, "")}/control/photos`, { width: 320, margin: 2 })
      .then((url) => {
        if (alive) setQr(url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [baseUrl]);

  const handleFiles = async (incoming: File[]) => {
    const picked = incoming.filter(isImage);
    if (!picked.length) {
      setError(t("upload.invalidType"));
      return;
    }
    setError("");
    setBusy(true);
    // Sequential: one big photo at a time keeps the phone happy. Progress is
    // reported via the jobs table, which the 500ms poll turns into skeletons.
    try {
      for (const file of picked) {
        await send(file, tags.trim());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void handleFiles(Array.from(e.dataTransfer.files));
  };
  const copyUrl = () => {
    urlRef.current?.select();
    document.execCommand("copy");
  };

  const startEdit = (id: string, title: string, tags: string[]) => {
    setEditingId(id);
    setEditTitle(title);
    setEditTags(tags.join(", "));
  };
  const saveEdit = async () => {
    if (!editingId) return;
    await editImage(editingId, {
      title: editTitle,
      tags: editTags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditingId(null);
  };

  const sorted = useMemo(() => {
    if (sort === "stable") return ordered;
    return [...images].sort((a, b) => {
      if (sort === "title") return (a.title || "").localeCompare(b.title || "");
      const ta = Date.parse(a.createdAt) || 0;
      const tb = Date.parse(b.createdAt) || 0;
      return sort === "newest"
        ? tb - ta || b.id.localeCompare(a.id)
        : ta - tb || a.id.localeCompare(b.id);
    });
  }, [sort, images, ordered]);

  const activeJobs = jobs.filter((j) => j.status === "pending" || j.status === "processing");
  const recent = jobs.filter((j) => j.status === "done" || j.status === "failed").slice(0, 4);

  return (
    <Stack gap="md">
      {/* 1. Upload / QR helper — first on every device */}
      <Card title={t("photos.addPhotos")}>
        <div
          className={`${styles["pick-zone"]} ${dragging ? styles.dragging : ""} ${busy ? styles.busy : ""}`}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <label className={styles["pick-button"]}>
            {busy ? t("upload.uploading") : t("upload.pick")}
            <input
              type="file"
              multiple
              accept="image/*,.heic,.heif,.dng"
              disabled={busy}
              onChange={(e) => {
                void handleFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </label>
          <p>{t("upload.dropHint")}</p>
          <p className={styles.fine}>{t("upload.limits")}</p>
        </div>

        <div className={styles["photos-upload-row"]}>
          <Field label={t("upload.tags")}>
            <TextInput
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder={t("upload.tagsPlaceholder")}
              disabled={busy}
            />
          </Field>
          <Button variant="secondary" size="compact" onClick={() => setQrOpen((v) => !v)}>
            {qrOpen ? t("photos.hidePhoneUpload") : t("photos.phoneUpload")}
          </Button>
        </div>
        {error && <p data-ui="error">{error}</p>}

        {qrOpen && (
          <div className={styles["qr-block"]}>
            <div>
              <h3>{t("upload.qrTitle")}</h3>
              <p>{t("upload.qrDesc")}</p>
              <Field label={t("upload.serverUrl")}>
                <div className={styles["url-row"]}>
                  <input
                    id="upload-url"
                    ref={urlRef}
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    inputMode="url"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                  <Button size="compact" onClick={copyUrl}>
                    {t("upload.copy")}
                  </Button>
                </div>
              </Field>
              <p className={styles.fine}>{t("upload.devHint")}</p>
            </div>
            <div className={styles["qr-frame"]}>
              {qr ? (
                <img src={qr} alt={t("upload.qrAlt")} />
              ) : (
                <span>{t("upload.qrGenerating")}</span>
              )}
            </div>
          </div>
        )}

        {(activeJobs.length > 0 || recent.length > 0) && (
          <div className={styles["transcode-summary"]}>
            <div data-ui="row">
              <StatusStat label={t("common.queued")} value={activeJobs.length} status="neutral" />
              <StatusStat
                label={t("common.succeeded")}
                value={recent.filter((j) => j.status === "done").length}
                status="success"
              />
              <StatusStat
                label={t("common.failed")}
                value={recent.filter((j) => j.status === "failed").length}
                status="danger"
              />
              {avgDurationMs > 0 && (
                <span className={styles.fine}>
                  {t("upload.avgDuration", { sec: (avgDurationMs / 1000).toFixed(1) })}
                </span>
              )}
            </div>
            {activeJobs.map((j) => (
              <div className={styles["job-line"]} key={j.id}>
                <span title={j.filename}>{j.filename}</span>
                <div data-ui="progress-track">
                  <div style={{ width: `${j.progress}%` }} />
                </div>
                <small>{j.stage}</small>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 2. Gallery / management — in-flight jobs show as CSS placeholders,
             replaced by the real thumbnail once the worker finishes. */}
      <Card title={t("photos.collection")}>
        <div data-ui="photos-toolbar">
          <span data-ui="muted">{t("photos.count", { count: images.length })}</span>
          <Select
            aria-label={t("photos.sortLabel")}
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </Select>
        </div>
        {loading ? (
          <p data-ui="muted">{t("photos.loading")}</p>
        ) : sorted.length === 0 && activeJobs.length === 0 ? (
          <EmptyState icon="🖼" title={t("photos.emptyTitle")} detail={t("photos.emptyDetail")} />
        ) : (
          <div className={partsStyles["photo-grid"]}>
            {activeJobs.map((job) => (
              <div
                className={`${partsStyles["photo-card"]} ${styles["photo-card--pending"]}`}
                key={`job-${job.id}`}
              >
                <div className={styles["photo-card__skeleton"]}>
                  <span className={styles["photo-card__skeleton-icon"]} aria-hidden="true">
                    🖼
                  </span>
                  <span className={styles["photo-card__skeleton-bar"]}>
                    <span style={{ width: `${job.progress}%` }} />
                  </span>
                </div>
                <div className={partsStyles.meta}>{job.filename}</div>
                <span className={styles["photo-card__badge"]}>{job.progress}%</span>
              </div>
            ))}
            {sorted.map((image) => (
              <div className={partsStyles["photo-card"]} key={image.id}>
                <img
                  src={image.thumbSrc || image.src}
                  alt={image.title || t("photos.altPhoto")}
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%2290%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%232a2a2a%22/%3E%3C/svg%3E";
                  }}
                />
                <div className={partsStyles.meta}>{image.title || t("photos.untitled")}</div>
                <button
                  className={partsStyles.delete}
                  type="button"
                  aria-label={t("common.delete")}
                  onClick={() => void removeImage(image.id)}
                >
                  ×
                </button>
                <button
                  className="photo-edit-btn"
                  type="button"
                  onClick={() => startEdit(image.id, image.title, image.tags)}
                >
                  {t("common.edit")}
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {editingId && (
        <Card title={t("photos.edit")}>
          <Field label={t("photos.title")}>
            <TextInput value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          </Field>
          <Field label={t("photos.tags")}>
            <TextInput value={editTags} onChange={(e) => setEditTags(e.target.value)} />
          </Field>
          <div data-ui="row">
            <Button variant="primary" onClick={() => void saveEdit()}>
              {t("common.save")}
            </Button>
            <Button onClick={() => setEditingId(null)}>{t("common.cancel")}</Button>
          </div>
        </Card>
      )}
    </Stack>
  );
}
