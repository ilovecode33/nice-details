import { useState } from "react";
import { Checkbox, Chip, RadioGroup, Segmented, Select, SliderRow, Stepper } from "@ilovecode33/ui";
import styles from "../ComponentReference.module.css";
import type { Translate } from "../i18n";

type PreviewProps = { t: Translate };

export function SegmentedPreview({ t }: PreviewProps) {
  const [filter, setFilter] = useState<"all" | "active" | "locked">("all");
  return (
    <div className={styles["reference__preview-stack"]}>
      <Segmented
        label={t("settings.filter")}
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: t("settings.all") },
          { value: "active", label: t("settings.active") },
          { value: "locked", label: t("demo.disabled"), disabled: true },
        ]}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {filter === "all" ? t("settings.all") : t("settings.active")}
      </p>
    </div>
  );
}

export function SelectPreview({ t }: PreviewProps) {
  const [tone, setTone] = useState("warm");
  const tones = [
    { value: "warm", label: t("tone.warm"), textValue: t("tone.warm"), swatch: "var(--accent)" },
    {
      value: "ocean",
      label: t("tone.ocean"),
      textValue: t("tone.ocean"),
      swatch: "var(--success)",
    },
    {
      value: "forest",
      label: t("tone.forest"),
      textValue: t("tone.forest"),
      swatch: "var(--danger)",
    },
    {
      value: "violet",
      label: t("tone.violet"),
      textValue: t("tone.violet"),
      swatch: "var(--accent-glow)",
    },
    {
      value: "citrus",
      label: t("tone.citrus"),
      textValue: t("tone.citrus"),
      swatch: "var(--text-dim)",
    },
  ];
  const current = tones.find((item) => item.value === tone)?.label ?? "";
  return (
    <div className={styles["reference__preview-stack"]}>
      <Select
        label={t("settings.tone")}
        value={tone}
        onChange={(event) => setTone(event.target.value)}
        options={tones.map((item) => ({
          value: item.value,
          label: item.label,
          textValue: item.textValue,
          leading: (
            <span
              className={styles["reference__swatch"]}
              style={{ background: item.swatch }}
              aria-hidden="true"
            />
          ),
        }))}
      />
      <Select
        label={`${t("settings.tone")} (${t("demo.disabled")})`}
        value="warm"
        disabled
        options={tones.map((item) => ({
          value: item.value,
          label: item.label,
          textValue: item.textValue,
        }))}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {t("settings.toneCurrent")}: {current}
      </p>
    </div>
  );
}

export function CheckboxPreview({ t }: PreviewProps) {
  const [checked, setChecked] = useState(false);
  return (
    <div className={styles["reference__preview-stack"]}>
      <Checkbox label={t("create.originals")} checked={checked} onChange={setChecked} />
      <p className={styles["reference__preview-note-text"]} role="status">
        {checked ? t("settings.active") : t("demo.disabled")}
      </p>
    </div>
  );
}

export function RadioGroupPreview({ t }: PreviewProps) {
  const [visibility, setVisibility] = useState<"private" | "shared">("private");
  return (
    <div className={styles["reference__preview-stack"]}>
      <RadioGroup
        label={t("create.visibility")}
        value={visibility}
        onChange={setVisibility}
        options={[
          { value: "private", label: t("create.private") },
          { value: "shared", label: t("create.shared") },
        ]}
      />
      <p className={styles["reference__preview-note-text"]} role="status">
        {visibility === "private" ? t("create.private") : t("create.shared")}
      </p>
    </div>
  );
}

export function ChipPreview({ t }: PreviewProps) {
  const tags = [
    { id: "favorites", label: t("library.tagFavorites") },
    { id: "recent", label: t("library.tagRecent") },
    { id: "hidden", label: t("library.tagHidden") },
  ];
  const [selected, setSelected] = useState<string[]>(["favorites"]);
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-row"]}>
        {tags.map((tag) => (
          <Chip key={tag.id} selected={selected.includes(tag.id)} onClick={() => toggle(tag.id)}>
            {tag.label}
          </Chip>
        ))}
      </div>
      <p className={styles["reference__preview-note-text"]} role="status">
        {t("library.selected")}: {selected.length}
      </p>
    </div>
  );
}

export function StepperPreview({ t }: PreviewProps) {
  const [copies, setCopies] = useState(2);
  return (
    <div className={styles["reference__preview-stack"]}>
      <Stepper label={t("create.copies")} min={1} max={5} value={copies} onChange={setCopies} />
      <p className={styles["reference__preview-note-text"]} role="status">
        {t("create.copies")}: {copies}
      </p>
    </div>
  );
}

export function SliderRowPreview({ t }: PreviewProps) {
  const [quality, setQuality] = useState(80);
  return (
    <SliderRow
      label={t("settings.quality")}
      min={40}
      max={100}
      step={10}
      value={quality}
      fmt={(value) => `${value}%`}
      onChange={setQuality}
    />
  );
}
