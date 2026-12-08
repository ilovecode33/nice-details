import { useMemo, useState } from "react";
import { renderMarkdown } from "@ilovecode33/md-render";
import {
  AccentSwitcher,
  Badge,
  Banner,
  Button,
  Card,
  Checkbox,
  Chip,
  Disclosure,
  Row,
  Segmented,
  Select,
  SliderRow,
  Switch,
  TextInput,
  ThemeSwitcher,
  useLocale,
  useTheme,
  type RadiusPreset,
} from "@ilovecode33/ui";
import styles from "../ComponentReference.module.css";
import { accentSwitcherLabels, themeSwitcherLabels, type Locale, type Translate } from "../i18n";
import { UI_FOUNDATION_FLOWCHART_BY_LOCALE } from "./uifoundationFlowchart";

export function ThemeProviderPreview({ t }: { t: Translate }) {
  const { radius, setRadius } = useTheme();
  const [sort, setSort] = useState("newest");
  const [backup, setBackup] = useState(true);
  const [keepOriginals, setKeepOriginals] = useState(true);
  const [favorite, setFavorite] = useState(true);
  const [quality, setQuality] = useState(80);

  return (
    <div className={styles["reference__preview-stack"]}>
      <div className={styles["reference__preview-controls"]}>
        <ThemeSwitcher labels={themeSwitcherLabels(t)} />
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
          <TextInput
            aria-label={t("reference.inputLabel")}
            placeholder={t("reference.inputPlaceholder")}
            readOnly
            value={t("settings.albumDefault")}
          />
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
          <SliderRow
            label={t("settings.quality")}
            min={50}
            max={100}
            step={5}
            value={quality}
            fmt={(v) => `${v}%`}
            onChange={setQuality}
          />
          <Row>
            <Chip selected={favorite} onClick={() => setFavorite((prev) => !prev)}>
              {t("library.tagFavorites")}
            </Chip>
            <Badge tone="accent">{t(`radius.${radius}`)}</Badge>
          </Row>
          <Disclosure title={t("library.details")}>
            <p>{t("library.detailsBody")}</p>
          </Disclosure>
          <Row>
            <Button variant="primary" size="compact">
              {t("reference.previewAction")}
            </Button>
            <Button variant="secondary" size="compact">
              {t("confirm.cancel")}
            </Button>
          </Row>
        </div>
      </Card>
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
      <div
        className={styles["reference__mermaid"]}
        // md-render escapes raw HTML and produces deterministic theme-tokenized SVG.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
