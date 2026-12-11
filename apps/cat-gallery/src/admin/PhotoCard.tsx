import { useState } from "react";
import { useI18n } from "../i18n/I18nContext";
import { Button, Field, TextArea, TextInput } from "@ilovecode33/ui";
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
        <img className={styles["photo-thumb"]} src={thumbSrc} alt={photo.title} loading="lazy" />
      ) : (
        <div className={styles["photo-thumb"]} aria-hidden="true" />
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
