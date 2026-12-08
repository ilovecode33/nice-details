import { useMemo } from "react";
import { renderMarkdown } from "@ilovecode33/md-render";
import { AccentSwitcher, ThemeSwitcher, useLocale } from "@ilovecode33/ui";
import styles from "../ComponentReference.module.css";
import { accentSwitcherLabels, themeSwitcherLabels, type Locale, type Translate } from "../i18n";
import { UI_FOUNDATION_FLOWCHART_BY_LOCALE } from "./uifoundationFlowchart";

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
