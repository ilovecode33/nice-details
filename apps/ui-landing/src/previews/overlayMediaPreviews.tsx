import { useState } from "react";
import {
  ActionSheet,
  AlertDialog,
  Button,
  Carousel,
  PhotoGrid,
  Popover,
  Sheet,
} from "@ilovecode33/ui";
import type { PhotoItem } from "@ilovecode33/ui-types";
import styles from "../ComponentReference.module.css";
import type { PreviewProps, Translate } from "./types";

export function SheetPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t("demo.openSheet")}
        </Button>
      </div>
      {outcome && (
        <p className={styles["reference__preview-note-text"]} role="status">
          {t("reference.outcome")}: {outcome}
        </p>
      )}
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setOutcome(t("progress.close"));
        }}
        title={t("intro.title")}
        closeLabel={t("progress.close")}
      >
        <p>{t("intro.body")}</p>
        <Button
          onClick={() => {
            setOpen(false);
            setOutcome(t("intro.gotIt"));
          }}
        >
          {t("intro.gotIt")}
        </Button>
      </Sheet>
    </div>
  );
}

export function ActionSheetPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t("progress.actionSheet")}
        </Button>
      </div>
      {outcome && (
        <p className={styles["reference__preview-note-text"]} role="status">
          {t("reference.outcome")}: {outcome}
        </p>
      )}
      <ActionSheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("progress.actionSheet")}
        cancelLabel={t("confirm.cancel")}
        actions={[
          { label: t("progress.action1"), onSelect: () => setOutcome(t("progress.action1")) },
          {
            label: t("progress.action2"),
            destructive: true,
            onSelect: () => setOutcome(t("progress.action2")),
          },
        ]}
      />
    </div>
  );
}

export function AlertDialogPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          {t("demo.openAlert")}
        </Button>
      </div>
      {outcome && (
        <p className={styles["reference__preview-note-text"]} role="status">
          {t("reference.outcome")}: {outcome}
        </p>
      )}
      <AlertDialog
        open={open}
        onClose={() => {
          setOpen(false);
          setOutcome((prev) => prev ?? t("confirm.cancel"));
        }}
        title={t("confirm.title")}
        message={t("confirm.body")}
        cancelLabel={t("confirm.cancel")}
        confirmLabel={t("confirm.confirm")}
        destructive
        onConfirm={() => setOutcome(t("confirm.confirm"))}
      />
    </div>
  );
}

export function PopoverPreview({ t }: PreviewProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles["reference__preview-anchor"]}>
      <Button variant="secondary" onClick={() => setOpen((prev) => !prev)}>
        {t("demo.openPopover")}
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} label={t("progress.popover")}>
        <p>{t("progress.popoverBody")}</p>
      </Popover>
    </div>
  );
}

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

export function PhotoGridPreview({ t }: PreviewProps) {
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

export function CarouselPreview({ t }: PreviewProps) {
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
