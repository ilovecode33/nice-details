import { useState } from "react";
import { Button, Carousel, PhotoGrid } from "@ilovecode33/ui";
import type { PhotoItem } from "@ilovecode33/ui-types";
import type { Translate } from "../i18n";
import styles from "../ComponentReference.module.css";

function useSamplePhotos(t: Translate): PhotoItem[] {
  return [
    {
      id: "mountains",
      alt: t("photo.mountains"),
      emoji: "⛰️",
      style: { background: "var(--bg-elevated-2)" },
    },
    {
      id: "ocean",
      alt: t("photo.ocean"),
      emoji: "🌊",
      style: { background: "var(--accent-soft)" },
    },
    {
      id: "forest",
      alt: t("photo.forest"),
      emoji: "🌲",
      style: { background: "var(--success-soft)" },
    },
    { id: "city", alt: t("photo.city"), emoji: "🌃", style: { background: "var(--danger-soft)" } },
  ];
}

export function PhotoGridPreview({ t }: { t: Translate }) {
  const photos = useSamplePhotos(t);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);

  const toggle = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        <Button
          size="compact"
          variant={selectionMode ? "primary" : "secondary"}
          onClick={() => setSelectionMode((prev) => !prev)}
        >
          {selectionMode ? t("gallery.done") : t("gallery.select")}
        </Button>
        {selectedIds.length > 0 && (
          <Button size="compact" variant="plain" onClick={() => setSelectedIds([])}>
            {t("gallery.clear")}
          </Button>
        )}
      </div>
      <PhotoGrid
        items={photos}
        label={t("gallery.gridLabel")}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onToggle={toggle}
        onOpen={(index) => setOpened(photos[index]?.alt ?? null)}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {t("gallery.selectedCount")}: {selectedIds.length}
        {opened ? ` · ${opened}` : ""}
      </p>
    </div>
  );
}

export function CarouselPreview({ t }: { t: Translate }) {
  const photos = useSamplePhotos(t);
  const [index, setIndex] = useState(0);
  return (
    <div className={styles["reference__preview-stack"]}>
      <Carousel
        items={photos}
        index={index}
        onIndexChange={setIndex}
        label={t("gallery.carouselLabel")}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {index + 1} / {photos.length}: {photos[index]?.alt}
      </p>
    </div>
  );
}
