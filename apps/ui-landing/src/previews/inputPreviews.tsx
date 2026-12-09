import { useState } from "react";
import {
  Button,
  Calendar,
  DatePicker,
  DateRangePicker,
  FormField,
  NumberField,
  SearchBar,
  Switch,
  TextArea,
  TextInput,
} from "@ilovecode33/ui";
import type { DateRange, DateRangePreset } from "@ilovecode33/ui-types";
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

export function NumberFieldPreview({ t }: { t: Translate }) {
  const [amount, setAmount] = useState("1200");
  return (
    <div className={styles["reference__preview-stack"]}>
      <FormField label={t("create.price")} hint={t("reference.numberHint")}>
        <NumberField
          name="budget"
          min={0}
          max={10000}
          step={50}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </FormField>
      <p className={styles["reference__preview-note-text"]} role="status">
        {amount || "—"}
      </p>
    </div>
  );
}

export function DatePickerPreview({ t }: { t: Translate }) {
  const [date, setDate] = useState("2026-08-18");
  return (
    <div className={styles["reference__preview-stack"]}>
      <FormField label={t("create.date")} hint={t("reference.dateHint")}>
        <DatePicker
          name="startDate"
          value={date}
          placeholder={t("calendar.selectDate")}
          dialogLabel={t("create.date")}
          closeLabel={t("reference.dismiss")}
          labels={{
            previousMonth: t("calendar.previousMonth"),
            nextMonth: t("calendar.nextMonth"),
            today: t("calendar.today"),
            clear: t("calendar.clear"),
          }}
          onChange={setDate}
        />
      </FormField>
      <p className={styles["reference__preview-note-text"]} role="status">
        {date || "—"}
      </p>
    </div>
  );
}

export function DateRangePickerPreview({ t }: { t: Translate }) {
  const [range, setRange] = useState<DateRange>({ start: "2026-08-18", end: "2026-09-17" });
  const presets: DateRangePreset[] = [
    { id: "1w", label: t("calendar.preset1Week"), days: 7 },
    { id: "1m", label: t("calendar.preset1Month"), months: 1 },
    { id: "2m", label: t("calendar.preset2Months"), months: 2 },
    { id: "3m", label: t("calendar.preset3Months"), months: 3 },
  ];
  return (
    <div className={styles["reference__preview-stack"]}>
      <FormField label={t("reference.dateRangeLabel")} hint={t("reference.dateRangeHint")}>
        <DateRangePicker
          name="scheduleWindow"
          value={range}
          presets={presets}
          presetsLabel={t("calendar.quickRanges")}
          placeholder={t("calendar.selectRange")}
          dialogLabel={t("reference.dateRangeLabel")}
          closeLabel={t("reference.dismiss")}
          labels={{
            previousMonth: t("calendar.previousMonth"),
            nextMonth: t("calendar.nextMonth"),
            today: t("calendar.today"),
            clear: t("calendar.clear"),
          }}
          onChange={setRange}
        />
      </FormField>
      <p className={styles["reference__preview-note-text"]} role="status">
        {range.start && range.end ? `${range.start} – ${range.end}` : "—"}
      </p>
    </div>
  );
}

export function CalendarPreview({ t }: { t: Translate }) {
  const [date, setDate] = useState("2026-08-18");
  return (
    <div className={styles["reference__preview-stack"]}>
      <Calendar
        value={date}
        onSelect={setDate}
        onClear={() => setDate("")}
        aria-label={t("create.date")}
        labels={{
          previousMonth: t("calendar.previousMonth"),
          nextMonth: t("calendar.nextMonth"),
          today: t("calendar.today"),
          clear: t("calendar.clear"),
        }}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {date || "—"}
      </p>
    </div>
  );
}

export function SearchBarPreview({ t }: { t: Translate }) {
  const [query, setQuery] = useState("");
  return (
    <div className={styles["reference__preview-stack"]}>
      <SearchBar
        value={query}
        onChange={setQuery}
        label={t("create.search")}
        placeholder={t("create.searchPlaceholder")}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {query || "—"}
      </p>
    </div>
  );
}

function validateAlbumName(value: string, t: Translate): string[] {
  const trimmed = value.trim();
  const errors: string[] = [];
  if (!trimmed) {
    errors.push(t("create.error"));
  }
  if (trimmed.length < 4) {
    errors.push(t("reference.errorMinLength"));
  }
  if (trimmed.length > 20) {
    errors.push(t("reference.errorMaxLength"));
  }
  if (trimmed && !/^[\p{L}\p{N}\s]+$/u.test(trimmed)) {
    errors.push(t("reference.errorInvalidChars"));
  }
  return errors;
}

export function FormFieldPreview({ t }: { t: Translate }) {
  const [value, setValue] = useState("");
  const [errorMode, setErrorMode] = useState<"none" | "single" | "multiple">("none");

  const error =
    errorMode === "single"
      ? !value.trim()
        ? t("create.error")
        : undefined
      : errorMode === "multiple"
        ? validateAlbumName(value, t)
        : undefined;

  const toggleSingleError = () => {
    setErrorMode((prev) => (prev === "single" ? "none" : "single"));
  };

  const toggleMultipleErrors = () => {
    if (errorMode === "multiple") {
      setErrorMode("none");
      return;
    }
    if (!value.trim() || validateAlbumName(value, t).length < 2) {
      setValue("a!");
    }
    setErrorMode("multiple");
  };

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
        <Button size="compact" variant="secondary" onClick={toggleSingleError}>
          {t("reference.toggleError")}
        </Button>
        <Button
          size="compact"
          variant={errorMode === "multiple" ? "destructive" : "secondary"}
          onClick={toggleMultipleErrors}
        >
          {t("reference.toggleMultipleErrors")}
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
