import { useState, type DragEvent } from "react";
import type { GalleryImage } from "@ilovecode33/image-gallery-shared";
import { useI18n } from "../i18n/I18nContext";
import { SliderRow as UiSliderRow } from "../ui";
import styles from "./DashboardParts.module.css";

export type TabId = "wall" | "photos";

export function copyToClipboard(text: string): void {
  navigator.clipboard.writeText(text).catch(() => {});
}

export function statusTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString();
}

export function SliderRow({
  label,
  min,
  max,
  step,
  value,
  fmt,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  fmt: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <UiSliderRow
      label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      fmt={fmt}
      onChange={onChange}
    />
  );
}

export function UploadZone({
  onFiles,
  uploading,
}: {
  onFiles: (files: File[]) => void;
  uploading: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const { t } = useI18n();

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    onFiles(Array.from(e.dataTransfer.files));
  };

  return (
    <label
      className={`${styles["upload-area"]} ${uploading ? styles.uploading : ""} ${dragging ? styles.dragging : ""}`}
      onDragEnter={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/jxl,.heic,.heif,.dng"
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {uploading
        ? t("upload.zoneUploading")
        : dragging
          ? t("upload.zoneDrop")
          : t("upload.zoneHint")}
      <div className={styles["drag-hint"]}>{t("common.multipleFiles")}</div>
    </label>
  );
}

export function PhotoGrid({
  images,
  onDelete,
  onEdit,
}: {
  images: GalleryImage[];
  onDelete: (image: GalleryImage) => void;
  onEdit: (image: GalleryImage) => void;
}) {
  const placeholder =
    "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%2290%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%232a2a2a%22/%3E%3C/svg%3E";
  const { t } = useI18n();
  return (
    <div className={styles["photo-grid"]}>
      {images.map((image) => (
        <div className={styles["photo-card"]} key={image.id}>
          <img
            src={image.thumbSrc || image.src}
            alt={image.title || t("photos.altPhoto")}
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = placeholder;
            }}
          />
          <div className={styles.meta}>{image.title || t("photos.untitled")}</div>
          <button
            className={styles.delete}
            type="button"
            aria-label={t("common.delete")}
            onClick={() => onDelete(image)}
          >
            ×
          </button>
          <button className="photo-edit-btn" type="button" onClick={() => onEdit(image)}>
            {t("common.edit")}
          </button>
        </div>
      ))}
    </div>
  );
}
