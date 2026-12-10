import type { CSSProperties } from "react";
import type { AccentBuilderLabels } from "@ilovecode33/ui-types";
import type { Palette } from "@ilovecode33/ui-tokens";
import { Badge } from "./Badge";
import { Button } from "./Button";
import styles from "./PalettePreview.module.css";

function previewVars(palette: Palette, resolved: "light" | "dark"): CSSProperties {
  return {
    "--accent": palette.accent,
    "--accent-ink": palette.ink,
    "--accent-soft": palette.soft,
    "--accent-glow": palette.glow,
    "--accent-tint": palette.tint,
    "--seg-thumb-stroke":
      resolved === "light"
        ? `color-mix(in srgb, ${palette.accent} 55%, transparent)`
        : "var(--glass-highlight)",
  } as CSSProperties;
}

/** Renders light/dark swatches and sample Button + Badge in a candidate palette. */
export function PalettePreview({
  palettes,
  resolved,
  labels,
}: {
  palettes: Record<"light" | "dark", Palette>;
  resolved: "light" | "dark";
  labels: Required<AccentBuilderLabels>;
}) {
  const active = palettes[resolved];
  return (
    <div className={styles.previewCard} style={previewVars(active, resolved)}>
      <div className={styles.previewHeader}>
        <h3 className={styles.previewHeading}>{labels.previewHeading}</h3>
        <span className={styles.previewHex}>{active.accent.toUpperCase()}</span>
      </div>
      <div className={styles.swatchRow}>
        <div className={styles.swatchItem}>
          <span
            className={styles.swatchDot}
            style={{ background: palettes.light.accent }}
            aria-hidden="true"
          />
          <span className={styles.swatchMeta}>
            <span className={styles.swatchLabel}>{labels.previewLight}</span>
            <span className={styles.swatchCode}>{palettes.light.accent.toUpperCase()}</span>
          </span>
        </div>
        <div className={styles.swatchItem}>
          <span
            className={styles.swatchDot}
            style={{ background: palettes.dark.accent }}
            aria-hidden="true"
          />
          <span className={styles.swatchMeta}>
            <span className={styles.swatchLabel}>{labels.previewDark}</span>
            <span className={styles.swatchCode}>{palettes.dark.accent.toUpperCase()}</span>
          </span>
        </div>
      </div>
      <div className={styles.sampleRow} aria-hidden="true">
        <Button variant="primary" size="compact" deform={false} tabIndex={-1}>
          {labels.previewSampleButton}
        </Button>
        <Badge tone="accent">{labels.previewSampleBadge}</Badge>
      </div>
    </div>
  );
}
