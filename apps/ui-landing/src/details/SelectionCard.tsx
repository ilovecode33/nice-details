import { useState } from "react";
import {
  Card,
  Checkbox,
  Chip,
  Field,
  NumberField,
  RadioGroup,
  Segmented,
  Select,
  SliderRow,
  Switch,
} from "@ilovecode33/ui";
import { group } from "../component-groups";
import { TONES, type Tone, type Translate } from "./shared";

export function SelectionCard({
  t,
  quality,
  onQualityChange,
}: {
  t: Translate;
  quality: number;
  onQualityChange: (value: number) => void;
}) {
  const [filter, setFilter] = useState<"all" | "active" | "archived">("all");
  const [backup, setBackup] = useState(true);
  const [tone, setTone] = useState<Tone>("warm");
  const [selectValue, setSelectValue] = useState("newest");
  const [checked, setChecked] = useState(true);
  const [visibility, setVisibility] = useState<"private" | "shared">("private");
  const [copies, setCopies] = useState(1);
  const [chip, setChip] = useState("favorites");

  return (
    <Card
      id="group-selection"
      title={t(group("selection").title)}
      subtitle={t(group("selection").subtitle)}
    >
      <div data-ui="stack stack--lg">
        <span id="component-segmented" className="component-anchor" aria-hidden="true" />
        <Segmented
          label={t("settings.filter")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: t("settings.all") },
            { value: "active", label: t("settings.active") },
            { value: "archived", label: t("settings.archived") },
          ]}
        />
        <span id="component-switch" className="component-anchor" aria-hidden="true" />
        <Switch checked={backup} onChange={setBackup} label={t("settings.backup")} />
        <span id="component-field" className="component-anchor" aria-hidden="true" />
        <span id="component-select" className="component-anchor" aria-hidden="true" />
        <Field label={t("settings.sort")}>
          <Select
            value={selectValue}
            onChange={(event) => setSelectValue(event.target.value)}
            options={[
              { value: "newest", label: t("settings.newest") },
              { value: "oldest", label: t("settings.oldest") },
              { value: "name", label: t("settings.byName") },
            ]}
          />
        </Field>
        <Field label={t("settings.tone")} hint={t("settings.toneHint")}>
          <Select<Tone>
            value={tone}
            onChange={(event) => setTone(event.target.value)}
            options={TONES.map((item) => ({
              value: item.value,
              label: t(item.key),
              leading: <span data-ui="color-swatch" style={{ background: item.color }} />,
            }))}
          />
        </Field>
        <span id="component-sliderrow" className="component-anchor" aria-hidden="true" />
        <SliderRow
          label={t("settings.quality")}
          min={10}
          max={100}
          step={5}
          value={quality}
          fmt={(v) => `${v}%`}
          onChange={onQualityChange}
        />
        <span id="component-checkbox" className="component-anchor" aria-hidden="true" />
        <Checkbox checked={checked} onChange={setChecked} label={t("create.originals")} />
        <span id="component-radiogroup" className="component-anchor" aria-hidden="true" />
        <RadioGroup
          label={t("create.visibility")}
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: "private", label: t("create.private") },
            { value: "shared", label: t("create.shared") },
          ]}
        />
        <span id="component-chip" className="component-anchor" aria-hidden="true" />
        <div data-ui="row">
          {["favorites", "recent", "hidden"].map((value) => (
            <Chip key={value} selected={chip === value} onClick={() => setChip(value)}>
              {t(
                value === "favorites"
                  ? "library.tagFavorites"
                  : value === "recent"
                    ? "library.tagRecent"
                    : "library.tagHidden",
              )}
            </Chip>
          ))}
        </div>
        <span id="component-stepper" className="component-anchor" aria-hidden="true" />
        <NumberField
          aria-label={t("create.copies")}
          value={copies}
          min={1}
          max={5}
          onValueChange={setCopies}
        />
      </div>
    </Card>
  );
}
