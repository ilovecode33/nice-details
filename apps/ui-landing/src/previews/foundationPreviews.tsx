import { useMemo, useState } from "react";
import { renderMarkdown } from "@ilovecode33/md-render";
import {
  AccentSwitcher,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Checkbox,
  Chip,
  DatePicker,
  Disclosure,
  List,
  NumberField,
  PersonalizedAccentSheet,
  ProgressBar,
  RadioGroup,
  Row,
  SearchBar,
  Segmented,
  Select,
  Skeleton,
  SliderRow,
  StatusStat,
  Switch,
  TabBar,
  TextArea,
  TextInput,
  ThemeSwitcher,
  Thumbnail,
  Toast,
  useAccent,
  useLocale,
  useTheme,
  type RadiusPreset,
} from "@ilovecode33/ui";
import styles from "../ComponentReference.module.css";
import { accentSwitcherLabels, themeSwitcherLabels, type Locale, type Translate } from "../i18n";
import { UI_FOUNDATION_FLOWCHART_BY_LOCALE } from "./uifoundationFlowchart";

export function ThemeProviderPreview({ t }: { t: Translate }) {
  const { radius, setRadius } = useTheme();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [backup, setBackup] = useState(true);
  const [keepOriginals, setKeepOriginals] = useState(true);
  const [visibility, setVisibility] = useState<"private" | "shared">("private");
  const [favorite, setFavorite] = useState(true);
  const [quality, setQuality] = useState(80);
  const [copies, setCopies] = useState(2);
  const [tab, setTab] = useState<"albums" | "shared" | "archive">("albums");
  const [selectedRow, setSelectedRow] = useState("travel");
  const [toastOpen, setToastOpen] = useState(false);

  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-controls"]}>
        <ThemeSwitcher labels={themeSwitcherLabels(t)} />
        <AccentSwitcher labels={accentSwitcherLabels(t)} />
        <Segmented<RadiusPreset>
          label={t("radius.group")}
          value={radius}
          onChange={setRadius}
          options={[
            { value: "sharp", label: t("radius.sharp") },
            { value: "default", label: t("radius.default") },
            { value: "rounded", label: t("radius.rounded") },
          ]}
        />
      </div>

      <Card title={t("settings.title")} subtitle={t(`radius.${radius}`)}>
        <div data-ui="stack stack--md">
          <Banner tone="info" message={t("progress.banner")} />

          <Row>
            <Avatar name="Alex Lin" />
            <Thumbnail emoji="⛰️" alt={t("library.albumTravel")} />
            <StatusStat label={t("upload.success")} value="24" status="success" />
            <Chip selected={favorite} onClick={() => setFavorite((prev) => !prev)}>
              {t("library.tagFavorites")}
            </Chip>
            <Badge tone="accent">{t(`radius.${radius}`)}</Badge>
          </Row>

          <SearchBar
            value={query}
            onChange={setQuery}
            label={t("create.search")}
            placeholder={t("create.searchPlaceholder")}
          />

          <TextInput
            aria-label={t("reference.inputLabel")}
            placeholder={t("reference.inputPlaceholder")}
            readOnly
            value={t("settings.albumDefault")}
          />

          <TextArea
            aria-label={t("reference.textareaLabel")}
            placeholder={t("reference.textareaPlaceholder")}
            rows={2}
            readOnly
            value={t("library.detailsBody")}
          />

          <div data-ui="stat-grid">
            <DatePicker aria-label={t("create.date")} defaultValue="2026-11-21" />
            <NumberField aria-label={t("create.price")} min={0} defaultValue={12} />
          </div>

          <Select
            aria-label={t("settings.sort")}
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            options={[
              { value: "newest", label: t("settings.newest") },
              { value: "oldest", label: t("settings.oldest") },
              { value: "name", label: t("settings.byName") },
            ]}
          />

          <Switch checked={backup} onChange={setBackup} label={t("settings.backup")} />

          <Checkbox
            checked={keepOriginals}
            onChange={setKeepOriginals}
            label={t("create.originals")}
          />

          <RadioGroup
            label={t("create.visibility")}
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: "private", label: t("create.private") },
              { value: "shared", label: t("create.shared") },
            ]}
          />

          <NumberField
            aria-label={t("create.copies")}
            value={copies}
            onValueChange={setCopies}
            min={1}
            max={10}
          />

          <SliderRow
            label={t("settings.quality")}
            min={50}
            max={100}
            step={5}
            value={quality}
            fmt={(v) => `${v}%`}
            onChange={setQuality}
          />

          <ProgressBar value={quality} max={100} label={t("progress.title")} />
          <Skeleton width="68%" height="1.1rem" />

          <TabBar
            variant="inline"
            label={t("library.tabsLabel")}
            value={tab}
            onChange={setTab}
            items={[
              { value: "albums", label: t("library.tabAlbums"), badge: "3" },
              { value: "shared", label: t("library.tabShared") },
              { value: "archive", label: t("library.tabArchive") },
            ]}
          />

          <List
            label={t("library.listLabel")}
            selectedId={selectedRow}
            onSelect={setSelectedRow}
            items={[
              {
                id: "travel",
                title: t("library.albumTravel"),
                subtitle: `24 ${t("library.photos")}`,
                trailing: <Badge tone="accent">24</Badge>,
              },
              {
                id: "family",
                title: t("library.albumFamily"),
                subtitle: `12 ${t("library.photos")}`,
                trailing: <Badge tone="success">12</Badge>,
              },
            ]}
          />

          <Disclosure title={t("library.details")}>
            <p>{t("library.detailsBody")}</p>
          </Disclosure>

          <Row>
            <Button variant="primary" size="compact" onClick={() => setToastOpen(true)}>
              {t("progress.showToast")}
            </Button>
            <Button variant="secondary" size="compact">
              {t("confirm.cancel")}
            </Button>
            <Button variant="destructive" size="compact">
              {t("confirm.confirm")}
            </Button>
          </Row>
        </div>
      </Card>

      <Toast
        tone="info"
        message={t("progress.toast")}
        visible={toastOpen}
        onDismiss={() => setToastOpen(false)}
      />
    </div>
  );
}

export function UIFoundationPreview({ t }: { t: Translate }) {
  const { locale } = useLocale();
  const markdown =
    UI_FOUNDATION_FLOWCHART_BY_LOCALE[locale as Locale] ?? UI_FOUNDATION_FLOWCHART_BY_LOCALE.en;
  const html = useMemo(() => renderMarkdown(markdown), [markdown]);

  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-controls"]}>
        <ThemeSwitcher labels={themeSwitcherLabels(t)} />
        <AccentSwitcher labels={accentSwitcherLabels(t)} />
      </div>
      <Card
        title={t("reference.uifoundationFlowTitle")}
        subtitle={t("reference.uifoundationFlowSubtitle")}
      >
        <div
          className={styles["reference__mermaid"]}
          // md-render escapes raw HTML and produces deterministic theme-tokenized SVG.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </Card>
    </div>
  );
}

export function ThemeSwitcherPreview({ t }: { t: Translate }) {
  return (
    <div className={styles["reference__preview-controls"]}>
      <ThemeSwitcher labels={themeSwitcherLabels(t)} />
    </div>
  );
}

export function AccentSwitcherPreview({ t }: { t: Translate }) {
  return (
    <div className={styles["reference__preview-controls"]}>
      <AccentSwitcher labels={accentSwitcherLabels(t)} />
    </div>
  );
}

export function PersonalizedAccentSheetPreview({ t }: { t: Translate }) {
  const [open, setOpen] = useState(false);
  const { customAccent, setAccent, setCustomAccent } = useAccent();
  const { resolved } = useTheme();
  const accentLabels = accentSwitcherLabels(t);

  return (
    <div className={styles["reference__preview-controls"]}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {accentLabels.builder?.title ?? t("accent.custom")}
      </Button>
      <PersonalizedAccentSheet
        open={open}
        existingConfig={customAccent}
        resolvedTheme={resolved}
        labels={accentLabels.builder}
        onUseExisting={() => {
          setAccent("custom");
          setOpen(false);
        }}
        onConfirm={(config) => {
          setCustomAccent(config);
          setAccent("custom");
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
