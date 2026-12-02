import { useState } from "react";
import { Button, FormField, Switch, TextArea, TextInput } from "@ilovecode33/ui";
import styles from "../ComponentReference.module.css";
import type { Translate } from "../i18n";

export function ButtonPreview({ t }: { t: Translate }) {
  const [lastAction, setLastAction] = useState<string | null>(null);
  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        <Button variant="primary" onClick={() => setLastAction(t("demo.primary"))}>
          {t("demo.primary")}
        </Button>
        <Button variant="secondary" onClick={() => setLastAction(t("demo.secondary"))}>
          {t("demo.secondary")}
        </Button>
        <Button variant="destructive" onClick={() => setLastAction(t("demo.destructive"))}>
          {t("demo.destructive")}
        </Button>
        <Button variant="plain" onClick={() => setLastAction(t("demo.plain"))}>
          {t("demo.plain")}
        </Button>
      </div>
      <div className={styles["reference__preview-row"]}>
        <Button size="compact" variant="secondary" onClick={() => setLastAction(t("demo.compact"))}>
          {t("demo.compact")}
        </Button>
        <Button disabled onClick={() => setLastAction(t("demo.disabled"))}>
          {t("demo.disabled")}
        </Button>
      </div>
      {lastAction && (
        <p className={styles["reference__preview-note-text"]} role="status">
          {t("demo.clicked")}: {lastAction}
        </p>
      )}
    </div>
  );
}

export function TextInputPreview({ t }: { t: Translate }) {
  const [value, setValue] = useState(t("settings.albumDefault"));
  return (
    <div className={styles["reference__preview-stack"]}>
      <FormField label={t("reference.inputLabel")} hint={t("reference.inputHint")}>
        <TextInput
          name="albumName"
          placeholder={t("reference.inputPlaceholder")}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </FormField>
      <p className={styles["reference__preview-note-text"]} role="status">
        {value}
      </p>
    </div>
  );
}

export function TextAreaPreview({ t }: { t: Translate }) {
  const [notes, setNotes] = useState("A few details for the trip.");
  return (
    <div className={styles["reference__preview-stack"]}>
      <FormField label={t("reference.textareaLabel")} hint={t("reference.textareaHint")}>
        <TextArea
          name="notes"
          placeholder={t("reference.textareaPlaceholder")}
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </FormField>
      <p className={styles["reference__preview-note-text"]} role="status">
        {notes}
      </p>
    </div>
  );
}

export function FormFieldPreview({ t }: { t: Translate }) {
  const [value, setValue] = useState("");
  const [showError, setShowError] = useState(false);
  const error = showError && !value.trim() ? t("create.error") : undefined;
  return (
    <div className={styles["reference__preview-stack"]}>
      <FormField label={t("create.name")} hint={t("create.nameHint")} error={error}>
        <TextInput
          name="albumTitle"
          placeholder={t("create.namePlaceholder")}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </FormField>
      <div className={styles["reference__preview-row"]}>
        <Button size="compact" variant="secondary" onClick={() => setShowError((prev) => !prev)}>
          {t("reference.toggleError")}
        </Button>
      </div>
    </div>
  );
}

export function SwitchPreview({ t }: { t: Translate }) {
  const [checked, setChecked] = useState(true);
  return (
    <div className={styles["reference__preview-stack"]}>
      <Switch label={t("settings.backup")} checked={checked} onChange={setChecked} />
      <p className={styles["reference__preview-note-text"]} role="status">
        {checked ? t("settings.active") : t("demo.disabled")}
      </p>
    </div>
  );
}
