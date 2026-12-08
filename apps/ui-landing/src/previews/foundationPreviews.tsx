import { useMemo } from "react";
import { renderMarkdown } from "@ilovecode33/md-render";
import {
  AccentSwitcher,
  Badge,
  Button,
  Card,
  Row,
  Segmented,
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
      <Card title={t("radius.group")} subtitle={t(`radius.${radius}`)}>
        <div data-ui="stack stack--sm">
          <TextInput
            aria-label={t("reference.inputLabel")}
            placeholder={t("reference.inputPlaceholder")}
            readOnly
            value={t("settings.albumDefault")}
          />
          <Row>
            <Button variant="primary" size="compact">
              {t("reference.previewAction")}
            </Button>
            <Button variant="secondary" size="compact">
              {t("confirm.cancel")}
            </Button>
            <Badge tone="accent">{t(`radius.${radius}`)}</Badge>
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
