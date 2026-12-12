import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nContext";
import { Button, Field, Skeleton, TextArea, TextInput } from "@ilovecode33/ui";
import type { AdminPhoto } from "./api";
import styles from "./AdminPage.module.css";

export interface PhotoPatch {
  title: string;
  description: string;
  tags: string[];
}

interface PhotoCardProps {
  photo: AdminPhoto;
  trashed: boolean;
  busy: boolean;
  onPatch: (id: string, patch: PhotoPatch) => void;
  onTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onPurge: (id: string) => void;
}

function parseTagsInput(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

/**
 * One managed photo: thumbnail, metadata, and its actions. Editing is
 * inline (title/description/tags); trashing is immediate but reversible,
 * while permanent purge is a two-step confirm so a stray tap can never
 * destroy a photo.
 */
export function PhotoCard({
  photo,
  trashed,
  busy,
  onPatch,
  onTrash,
  onRestore,
  onPurge,
}: PhotoCardProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [confirmingPurge, setConfirmingPurge] = useState(false);
  const [title, setTitle] = useState(photo.title);
  const [description, setDescription] = useState(photo.description);
  const [tags, setTags] = useState(photo.tags.join(", "));

  const thumb = photo.variants.thumb;
  const thumbSrc = thumb ? `/${thumb.key}` : undefined;
  // Thumbnail placeholder: show the Skeleton until the image arrives,
  // then fade it in (transition disabled under prefers-reduced-motion).
  const [thumbLoaded, setThumbLoaded] = useState(false);
  useEffect(() => {
    setThumbLoaded(false);
  }, [thumbSrc]);
  const takenLabel = photo.takenAt ? photo.takenAt.replace("T", " ").slice(0, 16) : null;

  const startEdit = () => {
    setTitle(photo.title);
    setDescription(photo.description);
    setTags(photo.tags.join(", "));
    setEditing(true);
  };
  const saveEdit = () => {
    onPatch(photo.id, { title, description, tags: parseTagsInput(tags) });
    setEditing(false);
  };

  return (
    <article className={styles["photo-card"]}>
      {thumbSrc ? (
        <div className={styles["photo-thumb-wrap"]}>
          {!thumbLoaded && (
            <div className={styles["photo-thumb-skeleton"]} aria-hidden="true">
              <Skeleton width="100%" height="100%" />
            </div>
          )}
          <img
            className={`${styles["photo-thumb"]}${thumbLoaded ? ` ${styles["photo-thumb-loaded"]}` : ""}`}
            src={thumbSrc}
            alt={photo.title}
            loading="lazy"
            onLoad={() => setThumbLoaded(true)}
            onError={() => setThumbLoaded(true)}
          />
        </div>
      ) : (
        <div
          className={`${styles["photo-thumb-wrap"]} ${styles["photo-thumb-placeholder"]}`}
          aria-hidden="true"
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            focusable="false"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="m5 19 5-5 3.5 3.5L17 14l2 2" />
          </svg>
        </div>
      )}
      <div className={styles["photo-meta"]}>
        <p className={styles["photo-title"]}>{photo.title || t("photos.untitled")}</p>
        <p className={styles["photo-sub"]}>
          {photo.width} × {photo.height}
          {takenLabel ? ` · ${takenLabel}` : ""}
        </p>
        {photo.tags.length > 0 && <p className={styles["photo-sub"]}>{photo.tags.join(" · ")}</p>}
        {photo.description && <p className={styles["photo-desc"]}>{photo.description}</p>}
      </div>

      {editing ? (
        <div className={styles["edit-form"]}>
          <Field label={t("admin.fieldTitle")}>
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label={t("admin.fieldDescription")}>
            <TextArea value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label={t("admin.fieldTags")}>
            <TextInput value={tags} onChange={(e) => setTags(e.target.value)} />
          </Field>
          <div className={styles["action-row"]}>
            <Button variant="primary" size="compact" disabled={busy} onClick={saveEdit}>
              {t("common.save")}
            </Button>
            <Button size="compact" disabled={busy} onClick={() => setEditing(false)}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles["action-row"]}>
          {!trashed && (
            <>
              <Button size="compact" disabled={busy} onClick={startEdit}>
                {t("common.edit")}
              </Button>
              <Button size="compact" disabled={busy} onClick={() => onTrash(photo.id)}>
                {t("admin.trashPhoto")}
              </Button>
            </>
          )}
          {trashed &&
            (confirmingPurge ? (
              <>
                <span className={styles["purge-note"]}>{t("admin.purgeConfirm")}</span>
                <Button
                  variant="destructive"
                  size="compact"
                  disabled={busy}
                  onClick={() => onPurge(photo.id)}
                >
                  {t("admin.purgePhoto")}
                </Button>
                <Button size="compact" disabled={busy} onClick={() => setConfirmingPurge(false)}>
                  {t("common.cancel")}
                </Button>
              </>
            ) : (
              <>
                <Button size="compact" disabled={busy} onClick={() => onRestore(photo.id)}>
                  {t("admin.restorePhoto")}
                </Button>
                <Button
                  variant="destructive"
                  size="compact"
                  disabled={busy}
                  onClick={() => setConfirmingPurge(true)}
                >
                  {t("admin.purgePhoto")}
                </Button>
              </>
            ))}
        </div>
      )}
    </article>
  );
}
