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
import { ArrowLeft, Check, ChevronRight, RefreshCw, Sparkles } from "lucide-react";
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
  previous: "Back",
  next: "Next",
  stepsLabel: "Personalization steps",
  stepOf: "Step {current} of {total}",
  backToQuestions: "Adjust answers",
  confirm: "Apply color",
  cancel: "Cancel",
  close: "Close",
};

type BuilderMode = "existing" | "wizard";

const TOTAL_WIZARD_STEPS = 5;
const PREVIEW_STEP_INDEX = 4;

function formatStepProgress(template: string, current: number, total: number): string {
  return template.replace("{current}", String(current)).replace("{total}", String(total));
}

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

function WizardStepper({
  activeStep,
  stepLabels,
  stepsLabel,
  stepOfTemplate,
  onSelectStep,
}: {
  activeStep: number;
  stepLabels: readonly string[];
  stepsLabel: string;
  stepOfTemplate: string;
  onSelectStep: (stepIndex: number) => void;
}) {
  return (
    <div className={styles.stepper}>
      <p className={styles.stepCounter}>
        {formatStepProgress(stepOfTemplate, activeStep + 1, stepLabels.length)}
      </p>
      <ol className={styles.stepList} aria-label={stepsLabel}>
        {stepLabels.map((stepName, index) => {
          const isCurrent = index === activeStep;
          const isCompleted = index < activeStep;
          return (
            <li key={stepName} className={styles.stepItem}>
              <button
                type="button"
                className={[
                  styles.stepButton,
                  isCurrent ? styles.stepButtonCurrent : "",
                  isCompleted ? styles.stepButtonCompleted : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={stepName}
                onClick={() => onSelectStep(index)}
              >
                <span className={styles.stepCircle} aria-hidden="true">
                  {isCompleted ? <Check /> : index + 1}
                </span>
              </button>
              {index < stepLabels.length - 1 && (
                <span
                  aria-hidden="true"
                  className={
                    isCompleted
                      ? `${styles.stepConnector} ${styles.stepConnectorCompleted}`
                      : styles.stepConnector
                  }
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Interactive modal sheet that guides the user step by step through four mood questions to craft
 * and confirm a personalized accent palette, or choose between keeping or regenerating an existing one.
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
  const [mode, setMode] = useState<BuilderMode>(() => (existingConfig ? "existing" : "wizard"));
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<PersonalizedAccentAnswers>(
    () => existingConfig?.answers ?? DEFAULT_PERSONALIZED_ACCENT_ANSWERS,
  );

  useEffect(() => {
    if (!open) return;
    setMode(existingConfig ? "existing" : "wizard");
    setStepIndex(0);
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

  const questionSteps = [
    {
      key: "moment",
      legend: l.momentLabel,
      options: ACCENT_MOMENTS.map((item) => ({
        value: item,
        label: momentLabels[item],
        selected: answers.moment === item,
        onSelect: () => {
          setAnswers((prev) => ({ ...prev, moment: item }));
          setStepIndex(1);
        },
      })),
    },
    {
      key: "energy",
      legend: l.energyLabel,
      options: ACCENT_ENERGIES.map((item) => ({
        value: item,
        label: energyLabels[item],
        selected: answers.energy === item,
        onSelect: () => {
          setAnswers((prev) => ({ ...prev, energy: item }));
          setStepIndex(2);
        },
      })),
    },
    {
      key: "tone",
      legend: l.toneLabel,
      options: ACCENT_TONES.map((item) => ({
        value: item,
        label: toneLabels[item],
        selected: answers.tone === item,
        onSelect: () => {
          setAnswers((prev) => ({ ...prev, tone: item }));
          setStepIndex(3);
        },
      })),
    },
    {
      key: "focus",
      legend: l.focusLabel,
      options: ACCENT_FOCUSES.map((item) => ({
        value: item,
        label: focusLabels[item],
        selected: answers.focus === item,
        onSelect: () => {
          setAnswers((prev) => ({ ...prev, focus: item }));
          setStepIndex(PREVIEW_STEP_INDEX);
        },
      })),
    },
  ] as const;

  const stepLabels = [
    l.momentLabel,
    l.energyLabel,
    l.toneLabel,
    l.focusLabel,
    l.previewHeading,
  ] as const;

  const sheetTitle = mode === "existing" ? l.existingTitle : l.title;
  const activeQuestion = stepIndex < questionSteps.length ? questionSteps[stepIndex] : null;
  const isFirstQuestion = stepIndex === 0;
  const isLastQuestion = stepIndex === questionSteps.length - 1;
  const isPreviewStep = stepIndex === PREVIEW_STEP_INDEX;

  const startWizard = () => {
    setMode("wizard");
    setStepIndex(0);
  };

  const content = (
    <Sheet open={open} onClose={onClose} title={sheetTitle} closeLabel={l.close}>
      <div className={styles.body}>
        {mode === "existing" && existingPalettes && (
          <>
            <p className={styles.hint}>{l.existingMessage}</p>
            <PalettePreview palettes={existingPalettes} resolved={resolvedTheme} labels={l} />
            <div className={styles.actions}>
              <Button variant="secondary" icon={<RefreshCw />} onClick={startWizard}>
                {l.regenerate}
              </Button>
              <Button variant="primary" onClick={onUseExisting}>
                {l.useCurrent}
              </Button>
            </div>
          </>
        )}

        {mode === "wizard" && (
          <>
            <WizardStepper
              activeStep={stepIndex}
              stepLabels={stepLabels}
              stepsLabel={l.stepsLabel}
              stepOfTemplate={l.stepOf}
              onSelectStep={(next) =>
                setStepIndex(Math.max(0, Math.min(TOTAL_WIZARD_STEPS - 1, next)))
              }
            />

            {activeQuestion && (
              <div key={activeQuestion.key} className={styles.stepPanel}>
                {isFirstQuestion && <p className={styles.hint}>{l.hint}</p>}
                <fieldset className={styles.question}>
                  <legend className={styles.questionLegend}>{activeQuestion.legend}</legend>
                  <div
                    className={styles.choiceGrid}
                    role="radiogroup"
                    aria-label={activeQuestion.legend}
                  >
                    {activeQuestion.options.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={option.selected}
                        className={
                          option.selected
                            ? `${styles.choice} ${styles.choiceSelected}`
                            : styles.choice
                        }
                        onClick={option.onSelect}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className={styles.actions}>
                  {isFirstQuestion ? (
                    <Button variant="secondary" onClick={onClose}>
                      {l.cancel}
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      icon={<ArrowLeft />}
                      onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                    >
                      {l.previous}
                    </Button>
                  )}
                  {isLastQuestion ? (
                    <Button
                      variant="primary"
                      icon={<Sparkles />}
                      onClick={() => setStepIndex(PREVIEW_STEP_INDEX)}
                    >
                      {l.generate}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      icon={<ChevronRight />}
                      onClick={() => setStepIndex((prev) => Math.min(PREVIEW_STEP_INDEX, prev + 1))}
                    >
                      {l.next}
                    </Button>
                  )}
                </div>
              </div>
            )}

            {isPreviewStep && (
              <div key="preview" className={styles.stepPanel}>
                <PalettePreview palettes={generated.palette} resolved={resolvedTheme} labels={l} />
                <div className={styles.actions}>
                  <Button variant="secondary" icon={<ArrowLeft />} onClick={() => setStepIndex(0)}>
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
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );

  if (typeof document === "undefined") return content;
  return createPortal(content, document.body);
}
