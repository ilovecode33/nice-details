import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  Divider,
  EmptyState,
  Field,
  RadioGroup,
  Segmented,
  Select,
  SliderRow,
  Stat,
  StatusStat,
  Stepper,
  Switch,
} from "@ilovecode33/ui";
import { Plus, Search } from "lucide-react";
import { group } from "../component-groups";
import { TONES, type Tone, type Translate } from "./shared";

export function PrimitivesCards({
  t,
  quality,
  onQualityChange,
}: {
  t: Translate;
  quality: number;
  onQualityChange: (value: number) => void;
}) {
  const [buttonAction, setButtonAction] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "archived">("all");
  const [backup, setBackup] = useState(true);
  const [tone, setTone] = useState<Tone>("warm");
  const [selectValue, setSelectValue] = useState("newest");
  const [checked, setChecked] = useState(true);
  const [visibility, setVisibility] = useState<"private" | "shared">("private");
  const [copies, setCopies] = useState(1);
  const [chip, setChip] = useState("favorites");

  const action = (label: string) => setButtonAction(`${t("demo.clicked")}: ${label}`);

  return (
    <>
      <Card
        id="group-button"
        title={t(group("button").title)}
        subtitle={t(group("button").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-button" className="component-anchor" aria-hidden="true" />
          <div data-ui="row">
            <Button variant="primary" onClick={() => action(t("demo.primary"))}>
              {t("demo.primary")}
            </Button>
            <Button variant="secondary" onClick={() => action(t("demo.secondary"))}>
              {t("demo.secondary")}
            </Button>
            <Button variant="destructive" onClick={() => action(t("demo.destructive"))}>
              {t("demo.destructive")}
            </Button>
            <Button variant="plain" onClick={() => action(t("demo.plain"))}>
              {t("demo.plain")}
            </Button>
          </div>
          <Divider />
          <div data-ui="row">
            <Button icon={<Plus />} onClick={() => action(t("demo.withIcon"))}>
              {t("demo.withIcon")}
            </Button>
            <Button size="compact" onClick={() => action(t("demo.compact"))}>
              {t("demo.compact")}
            </Button>
            <Button disabled>{t("demo.disabled")}</Button>
          </div>
          <Button variant="primary" block onClick={() => action(t("demo.block"))}>
            {t("demo.block")}
          </Button>
          {buttonAction && <p data-ui="muted">{buttonAction}</p>}
        </div>
      </Card>

      <Card
        id="group-layout"
        title={t(group("layout").title)}
        subtitle={t(group("layout").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-card" className="component-anchor" aria-hidden="true" />
          <span id="component-stack-row" className="component-anchor" aria-hidden="true" />
          <div data-ui="stack stack--sm">
            <span data-ui="muted">{t("demo.layout.subtitle")}</span>
            <div data-ui="row">
              <Badge>{t("demo.secondary")}</Badge>
              <Badge tone="accent">{t("demo.primary")}</Badge>
            </div>
          </div>
          <span id="component-divider" className="component-anchor" aria-hidden="true" />
          <Divider />
        </div>
      </Card>

      <Card
        id="group-display"
        title={t(group("display").title)}
        subtitle={t(group("display").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-stat" className="component-anchor" aria-hidden="true" />
          <span id="component-statusstat" className="component-anchor" aria-hidden="true" />
          <div data-ui="stat-grid">
            <Stat label={t("upload.albums")} value={12} tone="accent" />
            <StatusStat label={t("upload.success")} value={24} status="success" />
            <StatusStat label={t("upload.failed")} value={2} status="danger" />
          </div>
          <span id="component-badge" className="component-anchor" aria-hidden="true" />
          <div data-ui="row">
            <Badge>{t("settings.all")}</Badge>
            <Badge tone="success">{t("upload.success")}</Badge>
            <Badge tone="danger">{t("upload.failed")}</Badge>
          </div>
          <span id="component-emptystate" className="component-anchor" aria-hidden="true" />
          <EmptyState
            icon={<Search />}
            title={t("search.emptyTitle")}
            detail={t("search.emptyDetail")}
          />
        </div>
      </Card>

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
          <Stepper label={t("create.copies")} value={copies} min={1} max={5} onChange={setCopies} />
        </div>
      </Card>
    </>
  );
}
