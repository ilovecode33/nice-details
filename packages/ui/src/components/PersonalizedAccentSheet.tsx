import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { AccentBuilderLabels } from "@ilovecode33/ui-types";
import {
  ACCENT_ENERGIES,
  ACCENT_FOCUSES,
  ACCENT_MOMENTS,
  ACCENT_TONES,
  DEFAULT_PERSONALIZED_ACCENT_ANSWERS,
  buildCustomAccentPalette,
  generatePersonalizedAccent,
  type AccentEnergy,
  type AccentFocus,
  type AccentMoment,
  type AccentTone,
  type CustomAccentConfig,
  type Palette,
  type PersonalizedAccentAnswers,
} from "@ilovecode33/ui-tokens";
import { RefreshCw, Sparkles } from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import styles from "./PersonalizedAccentSheet.module.css";

const DEFAULT_BUILDER_LABELS: Required<AccentBuilderLabels> = {
  title: "Personalize theme color",
  existingTitle: "Your personalized color",
  existingMessage:
    "You already have a personalized theme color. Use your current color or answer the questions again to generate a new one.",
  useCurrent: "Use current color",
  regenerate: "Generate new color",
  hint: "Answer four quick questions to craft an accent palette tailored to your mood.",
  momentLabel: "1. Which atmosphere feels right?",
  momentDawn: "Dawn",
  momentCoast: "Coast",
  momentForest: "Forest",
  momentTwilight: "Twilight",
  momentGolden: "Golden hour",
  energyLabel: "2. How vibrant should it feel?",
  energyCalm: "Calm",
  energyBalanced: "Balanced",
  energyVivid: "Vivid",
  toneLabel: "3. Which temperature do you prefer?",
  toneWarm: "Warm",
  toneNeutral: "Neutral",
  toneCool: "Cool",
  focusLabel: "4. What mood fits your space?",
  focusDeep: "Deep focus",
  focusFresh: "Fresh & airy",
  focusBold: "Bold & expressive",
  previewHeading: "Generated palette",
  previewLight: "Light",
  previewDark: "Dark",
  previewSampleButton: "Primary action",
  previewSampleBadge: "Selected",
  generate: "Generate color",
  backToQuestions: "Adjust answers",
  confirm: "Apply color",
  cancel: "Cancel",
  close: "Close",
};

type BuilderStep = "existing" | "questions" | "confirm";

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

function PalettePreview({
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

/**
 * Interactive modal sheet that guides the user through four mood questions to craft and
 * confirm a personalized accent palette, or choose between keeping or regenerating an existing one.
 */
export function PersonalizedAccentSheet({
  open,
  existingConfig,
  resolvedTheme,
  labels,
  onUseExisting,
  onConfirm,
  onClose,
}: {
  open: boolean;
  existingConfig: CustomAccentConfig | null;
  resolvedTheme: "light" | "dark";
  labels?: AccentBuilderLabels;
  onUseExisting: () => void;
  onConfirm: (config: CustomAccentConfig) => void;
  onClose: () => void;
}) {
  const l = { ...DEFAULT_BUILDER_LABELS, ...labels };
  const [step, setStep] = useState<BuilderStep>(() => (existingConfig ? "existing" : "questions"));
  const [answers, setAnswers] = useState<PersonalizedAccentAnswers>(
    () => existingConfig?.answers ?? DEFAULT_PERSONALIZED_ACCENT_ANSWERS,
  );

  useEffect(() => {
    if (!open) return;
    setStep(existingConfig ? "existing" : "questions");
    setAnswers(existingConfig?.answers ?? DEFAULT_PERSONALIZED_ACCENT_ANSWERS);
  }, [open, existingConfig]);

  const existingPalettes = useMemo(
    () =>
      existingConfig
        ? buildCustomAccentPalette(existingConfig.hue, existingConfig.saturation)
        : null,
    [existingConfig],
  );
  const generated = useMemo(() => generatePersonalizedAccent(answers), [answers]);

  const momentLabels: Record<AccentMoment, string> = {
    dawn: l.momentDawn,
    coast: l.momentCoast,
    forest: l.momentForest,
    twilight: l.momentTwilight,
    golden: l.momentGolden,
  };
  const energyLabels: Record<AccentEnergy, string> = {
    calm: l.energyCalm,
    balanced: l.energyBalanced,
    vivid: l.energyVivid,
  };
  const toneLabels: Record<AccentTone, string> = {
    warm: l.toneWarm,
    neutral: l.toneNeutral,
    cool: l.toneCool,
  };
  const focusLabels: Record<AccentFocus, string> = {
    deep: l.focusDeep,
    fresh: l.focusFresh,
    bold: l.focusBold,
  };

  const sheetTitle = step === "existing" ? l.existingTitle : l.title;

  const content = (
    <Sheet open={open} onClose={onClose} title={sheetTitle} closeLabel={l.close}>
      <div className={styles.body}>
        {step === "existing" && existingPalettes && (
          <>
            <p className={styles.hint}>{l.existingMessage}</p>
            <PalettePreview palettes={existingPalettes} resolved={resolvedTheme} labels={l} />
            <div className={styles.actions}>
              <Button variant="secondary" icon={<RefreshCw />} onClick={() => setStep("questions")}>
                {l.regenerate}
              </Button>
              <Button variant="primary" onClick={onUseExisting}>
                {l.useCurrent}
              </Button>
            </div>
          </>
        )}

        {step === "questions" && (
          <>
            <p className={styles.hint}>{l.hint}</p>
            <div className={styles.questions}>
              <fieldset className={styles.question}>
                <legend className={styles.questionLegend}>{l.momentLabel}</legend>
                <div className={styles.choiceGrid} role="radiogroup" aria-label={l.momentLabel}>
                  {ACCENT_MOMENTS.map((item) => {
                    const selected = answers.moment === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={
                          selected ? `${styles.choice} ${styles.choiceSelected}` : styles.choice
                        }
                        onClick={() => setAnswers((prev) => ({ ...prev, moment: item }))}
                      >
                        {momentLabels[item]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className={styles.question}>
                <legend className={styles.questionLegend}>{l.energyLabel}</legend>
                <div className={styles.choiceGrid} role="radiogroup" aria-label={l.energyLabel}>
                  {ACCENT_ENERGIES.map((item) => {
                    const selected = answers.energy === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={
                          selected ? `${styles.choice} ${styles.choiceSelected}` : styles.choice
                        }
                        onClick={() => setAnswers((prev) => ({ ...prev, energy: item }))}
                      >
                        {energyLabels[item]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className={styles.question}>
                <legend className={styles.questionLegend}>{l.toneLabel}</legend>
                <div className={styles.choiceGrid} role="radiogroup" aria-label={l.toneLabel}>
                  {ACCENT_TONES.map((item) => {
                    const selected = answers.tone === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={
                          selected ? `${styles.choice} ${styles.choiceSelected}` : styles.choice
                        }
                        onClick={() => setAnswers((prev) => ({ ...prev, tone: item }))}
                      >
                        {toneLabels[item]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className={styles.question}>
                <legend className={styles.questionLegend}>{l.focusLabel}</legend>
                <div className={styles.choiceGrid} role="radiogroup" aria-label={l.focusLabel}>
                  {ACCENT_FOCUSES.map((item) => {
                    const selected = answers.focus === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={
                          selected ? `${styles.choice} ${styles.choiceSelected}` : styles.choice
                        }
                        onClick={() => setAnswers((prev) => ({ ...prev, focus: item }))}
                      >
                        {focusLabels[item]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
            <div className={styles.actions}>
              <Button variant="secondary" onClick={onClose}>
                {l.cancel}
              </Button>
              <Button variant="primary" icon={<Sparkles />} onClick={() => setStep("confirm")}>
                {l.generate}
              </Button>
            </div>
          </>
        )}

        {step === "confirm" && (
          <>
            <PalettePreview palettes={generated.palette} resolved={resolvedTheme} labels={l} />
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setStep("questions")}>
                {l.backToQuestions}
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  onConfirm({
                    version: generated.version,
                    hue: generated.hue,
                    saturation: generated.saturation,
                    answers: generated.answers,
                  })
                }
              >
                {l.confirm}
              </Button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );

  if (typeof document === "undefined") return content;
  return createPortal(content, document.body);
}
