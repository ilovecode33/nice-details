import { ArrowLeft } from "lucide-react";
import type { AccentBuilderLabels } from "@ilovecode33/ui-types";
import type { Palette } from "@ilovecode33/ui-tokens";
import { Button } from "./Button";
import { PalettePreview } from "./PalettePreview";
import styles from "./PersonalizedAccentSheet.module.css";

export interface AccentPreviewStepProps {
  palettes: Record<"light" | "dark", Palette>;
  resolved: "light" | "dark";
  labels: Required<AccentBuilderLabels>;
  backLabel: string;
  confirmLabel: string;
  onBack: () => void;
  onConfirm: () => void;
}

/** Generated-palette preview with Back-to-questions and confirm actions. */
export function AccentPreviewStep({
  palettes,
  resolved,
  labels,
  backLabel,
  confirmLabel,
  onBack,
  onConfirm,
}: AccentPreviewStepProps) {
  return (
    <div className={styles.stepPanel}>
      <PalettePreview palettes={palettes} resolved={resolved} labels={labels} />
      <div className={styles.actions}>
        <Button variant="secondary" icon={<ArrowLeft />} onClick={onBack}>
          {backLabel}
        </Button>
        <Button variant="primary" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
