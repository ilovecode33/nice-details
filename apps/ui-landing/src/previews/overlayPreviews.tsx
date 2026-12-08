import { useState } from "react";
import { ActionSheet, AlertDialog, Button, Popover, Sheet, Watermark } from "@ilovecode33/ui";
import type { Translate } from "../i18n";
import styles from "../ComponentReference.module.css";

export function SheetPreview({ t }: { t: Translate }) {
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

export function ActionSheetPreview({ t }: { t: Translate }) {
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

export function AlertDialogPreview({ t }: { t: Translate }) {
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

export function PopoverPreview({ t }: { t: Translate }) {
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

export function WatermarkPreview({ t }: { t: Translate }) {
  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        minHeight: "140px",
        padding: "var(--space-4)",
        borderRadius: "var(--radius)",
        border: "1px solid var(--border)",
        background: "var(--bg-elevated)",
      }}
    >
      <Watermark text={t("watermark.demoText")} badge={t("watermark.demoBadge")} rows={2} />
      <p className={styles["reference__preview-note-text"]}>{t("watermark.demoBody")}</p>
    </div>
  );
}
